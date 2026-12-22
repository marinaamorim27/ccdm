import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ingestUpload } from "@/lib/admin/media/ingest";
import { MediaError } from "@/lib/admin/media/process";
import { syncMediaVisibility } from "@/lib/admin/media/visibility";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  supabaseUrl,
  userClient,
} from "../support/supabase";

type Client = Awaited<ReturnType<typeof userClient>>;

const email = `fotos-${randomUUID()}@exemplo.test`;
const password = `Senha-${randomUUID()}`;
let userId: string;
let editor: Client;
const createdMedia: string[] = [];
const createdNews: string[] = [];

async function gpsJpeg() {
  return sharp({ create: { width: 1200, height: 800, channels: 3, background: "#2255aa" } })
    .jpeg()
    .withExif({
      IFD0: { Make: "Camara de teste" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 20/1 0/1" },
    })
    .toBuffer();
}

async function upload(body: Buffer) {
  const path = `envios/${randomUUID()}`;
  const { error } = await editor.storage
    .from("media-private")
    .upload(path, body, { contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}

async function ingest() {
  const { id } = await ingestUpload(editor, {
    uploadPath: await upload(await gpsJpeg()),
    alt: "Fotografia de teste",
  });
  createdMedia.push(id);
  return id;
}

async function mediaRow(id: string) {
  const { data, error } = await adminClient()
    .from("media")
    .select("bucket, storage_path, is_public, mime_type, width, height")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

const publicUrl = (path: string) =>
  `${supabaseUrl()}/storage/v1/object/public/media-public/${path}`;

async function createNews(coverId: string, status: "draft" | "published") {
  const slug = `teste-fotos-${randomUUID()}`;
  const { data, error } = await editor
    .from("news")
    .insert({ slug, title: `Notícia ${slug}`, cover_media_id: coverId, status })
    .select("id")
    .single();
  if (error) throw error;
  createdNews.push(data.id);
  return data.id;
}

async function setStatus(newsId: string, status: "draft" | "published") {
  const { error } = await editor.from("news").update({ status }).eq("id", newsId);
  if (error) throw error;
}

beforeAll(async () => {
  userId = (await createTestUser(email, password, { role: "editor" })).id;
  editor = await userClient(email, password);
});

afterAll(async () => {
  const admin = adminClient();
  if (createdNews.length) await admin.from("news").delete().in("id", createdNews);
  if (createdMedia.length) {
    const { data } = await admin
      .from("media")
      .select("storage_path, variants")
      .in("id", createdMedia);
    const paths = (data ?? []).flatMap((row) => [
      row.storage_path,
      ...((row.variants as { thumb?: string }).thumb
        ? [(row.variants as { thumb: string }).thumb]
        : []),
    ]);
    if (paths.length) {
      await admin.storage.from("media-private").remove(paths);
      await admin.storage.from("media-public").remove(paths);
    }
    await admin.from("media").delete().in("id", createdMedia);
  }
  if (userId) await deleteTestUser(userId);
});

describe("envio e processamento", () => {
  it("ingestUpload grava WebP sem EXIF em fotografias/ e apaga o envio", async () => {
    const uploadPath = await upload(await gpsJpeg());
    const { id } = await ingestUpload(editor, {
      uploadPath,
      alt: "Equipa em campo",
      credit: "CCDM",
    });
    createdMedia.push(id);

    const row = await mediaRow(id);
    expect(row).toMatchObject({
      bucket: "media-private",
      is_public: false,
      mime_type: "image/webp",
      width: 1200,
      height: 800,
    });
    expect(row.storage_path).toMatch(/^fotografias\/[0-9a-f-]{36}\.webp$/);

    const { data: file } = await adminClient()
      .storage.from("media-private")
      .download(row.storage_path);
    const meta = await sharp(Buffer.from(await file!.arrayBuffer())).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();

    const { data: original } = await adminClient()
      .storage.from("media-private")
      .download(uploadPath);
    expect(original).toBeNull();

    // Miniatura de 400 px para o painel, só no bucket privado.
    const { data: withVariants } = await adminClient()
      .from("media")
      .select("variants")
      .eq("id", id)
      .single();
    const thumb = (withVariants!.variants as { thumb?: string }).thumb!;
    expect(thumb).toMatch(/^miniaturas\/[0-9a-f-]{36}\.webp$/);
    const { data: thumbFile } = await adminClient().storage.from("media-private").download(thumb);
    const thumbMeta = await sharp(Buffer.from(await thumbFile!.arrayBuffer())).metadata();
    expect(Math.max(thumbMeta.width!, thumbMeta.height!)).toBe(400);
    expect(thumbMeta.exif).toBeUndefined();
  });

  it("um ficheiro de texto enviado como .jpg é recusado e não fica nada gravado", async () => {
    const { count: before } = await adminClient()
      .from("media")
      .select("id", { count: "exact", head: true });
    const uploadPath = await upload(Buffer.from("isto não é uma fotografia"));
    await expect(ingestUpload(editor, { uploadPath, alt: "x" })).rejects.toThrow(MediaError);
    const { count: after } = await adminClient()
      .from("media")
      .select("id", { count: "exact", head: true });
    expect(after).toBe(before);
    const { data: original } = await adminClient()
      .storage.from("media-private")
      .download(uploadPath);
    expect(original).toBeNull();
  });

  it("recusa caminhos fora de envios/ e texto alternativo vazio", async () => {
    await expect(
      ingestUpload(editor, { uploadPath: "exemplo/futebol-22.webp", alt: "x" }),
    ).rejects.toThrow(MediaError);
    await expect(
      ingestUpload(editor, { uploadPath: `envios/${randomUUID()}`, alt: "   " }),
    ).rejects.toThrow(MediaError);
  });
});

describe("visibilidade entre buckets", () => {
  it("uma fotografia de rascunho não está acessível pelo URL público", async () => {
    const id = await ingest();
    await createNews(id, "draft");
    await syncMediaVisibility(editor, [id]);
    const row = await mediaRow(id);
    expect(row.bucket).toBe("media-private");
    expect((await fetch(publicUrl(row.storage_path))).ok).toBe(false);
    const privateUrl = `${supabaseUrl()}/storage/v1/object/public/media-private/${row.storage_path}`;
    expect((await fetch(privateUrl)).ok).toBe(false);
  });

  it("ao publicar a notícia, a fotografia passa para o bucket público", async () => {
    const id = await ingest();
    const newsId = await createNews(id, "draft");
    await setStatus(newsId, "published");
    await syncMediaVisibility(editor, [id]);
    const row = await mediaRow(id);
    expect(row).toMatchObject({ bucket: "media-public", is_public: true });
    expect((await fetch(publicUrl(row.storage_path))).status).toBe(200);
  });

  it("com duas notícias publicadas, só sai do bucket público quando ambas são retiradas", async () => {
    const id = await ingest();
    const a = await createNews(id, "published");
    const b = await createNews(id, "published");
    await syncMediaVisibility(editor, [id, id, null, undefined]);
    const { storage_path: path } = await mediaRow(id);
    expect((await fetch(publicUrl(path))).status).toBe(200);

    await setStatus(a, "draft");
    await syncMediaVisibility(editor, [id]);
    expect((await mediaRow(id)).bucket).toBe("media-public");
    expect((await fetch(publicUrl(path))).status).toBe(200);

    await setStatus(b, "draft");
    await syncMediaVisibility(editor, [id]);
    expect(await mediaRow(id)).toMatchObject({ bucket: "media-private", is_public: false });
    expect((await fetch(publicUrl(path))).ok).toBe(false);
    // O original privado nunca é apagado.
    const { data } = await adminClient().storage.from("media-private").download(path);
    expect(data).not.toBeNull();
  });

  it("sincronizar duas vezes seguidas não falha", async () => {
    const id = await ingest();
    await createNews(id, "published");
    await syncMediaVisibility(editor, [id]);
    await syncMediaVisibility(editor, [id]);
    expect((await mediaRow(id)).bucket).toBe("media-public");
  });
});
