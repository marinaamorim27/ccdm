import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ingestUpload } from "@/lib/admin/media/ingest";
import { syncMediaVisibility } from "@/lib/admin/media/visibility";
import { adminClient, createTestUser, deleteTestUser, userClient } from "../support/supabase";

type Client = Awaited<ReturnType<typeof userClient>>;

const email = `galerias-${randomUUID()}@exemplo.test`;
const password = `Senha-${randomUUID()}`;
let userId: string;
let direcao: Client;
const createdMedia: string[] = [];
let galleryId: string | undefined;

async function photo(alt: string) {
  const body = await sharp({
    create: { width: 800, height: 600, channels: 3, background: "#aa2233" },
  })
    .jpeg()
    .toBuffer();
  const path = `envios/${randomUUID()}`;
  const { error } = await direcao.storage
    .from("media-private")
    .upload(path, body, { contentType: "image/jpeg" });
  if (error) throw error;
  const { id } = await ingestUpload(direcao, { uploadPath: path, alt });
  createdMedia.push(id);
  return id;
}

async function visibility(ids: string[]) {
  const { data } = await adminClient()
    .from("media")
    .select("id, is_public, bucket")
    .in("id", ids)
    .order("id");
  return (data ?? []).map((row) => [row.is_public, row.bucket]);
}

beforeAll(async () => {
  const user = await createTestUser(email, password, { role: "direcao" });
  userId = user.id;
  direcao = await userClient(email, password);
});

afterAll(async () => {
  const admin = adminClient();
  if (galleryId) await admin.from("galleries").delete().eq("id", galleryId);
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

describe("galerias e visibilidade das fotografias", () => {
  it("fotografias de uma galeria publicada ficam públicas; eliminar a galeria volta a torná-las privadas", async () => {
    const ids = [await photo("Jogo de teste A"), await photo("Jogo de teste B")];
    expect(await visibility(ids)).toEqual([
      [false, "media-private"],
      [false, "media-private"],
    ]);

    const { data: gallery, error } = await direcao
      .from("galleries")
      .insert({
        title: "Galeria de teste",
        slug: `teste-${randomUUID().slice(0, 12)}`,
        status: "published",
      })
      .select("id")
      .single();
    if (error) throw error;
    galleryId = gallery.id;
    const items = await direcao
      .from("gallery_items")
      .insert(
        ids.map((media_id, index) => ({
          gallery_id: gallery.id,
          media_id,
          position: (index + 1) * 10,
        })),
      );
    if (items.error) throw items.error;

    await syncMediaVisibility(direcao, ids);
    expect(await visibility(ids)).toEqual([
      [true, "media-public"],
      [true, "media-public"],
    ]);

    await direcao.from("galleries").delete().eq("id", gallery.id);
    galleryId = undefined;
    await syncMediaVisibility(direcao, ids);
    expect(await visibility(ids)).toEqual([
      [false, "media-private"],
      [false, "media-private"],
    ]);
  });
});
