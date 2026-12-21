import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/lib/supabase/database.types";
import {
  adminClient,
  createTestUser,
  deleteTestUser,
  supabaseUrl,
  type TestRole,
} from "../support/supabase";
import { totp } from "../support/totp";

/**
 * Testes de integração pela API pública (PostgREST e Storage), tal como um
 * browser a usaria: confirmam que as permissões são aplicadas no servidor e
 * na base de dados, e não apenas escondidas na interface.
 * Correm contra o Supabase LOCAL (`npm run db:start`).
 */

type Client = SupabaseClient<Database>;

const publishableKey = () => process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const newClient = (): Client =>
  createClient<Database>(supabaseUrl(), publishableKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  });

const run = randomUUID().slice(0, 8);
const createdUsers: string[] = [];
const createdNews: string[] = [];
const createdFiles: { bucket: string; path: string }[] = [];

async function userClient(role: TestRole, options: { active?: boolean } = {}) {
  const email = `int-${role}-${randomUUID().slice(0, 8)}@exemplo.test`;
  const password = `Macieira-${randomUUID().slice(0, 8)}1`;
  const user = await createTestUser(email, password, { role, ...options });
  createdUsers.push(user.id);
  const client = newClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return { client, id: user.id };
}

/** Ativa o TOTP e eleva a sessão para aal2. */
async function elevateToAal2(client: Client) {
  const { data, error } = await client.auth.mfa.enroll({ factorType: "totp" });
  if (error) throw error;
  const { error: verifyError } = await client.auth.mfa.challengeAndVerify({
    factorId: data.id,
    code: totp(data.totp.secret),
  });
  if (verifyError) throw verifyError;
}

function draftNews(slugSuffix: string) {
  return {
    slug: `int-${run}-${slugSuffix}`,
    title: `Notícia de teste ${slugSuffix}`,
  };
}

let anon: Client;
let editor: { client: Client; id: string };
let editor2: { client: Client; id: string };
let direcao: { client: Client; id: string };
let adminAal1: { client: Client; id: string };
let inactive: { client: Client; id: string };

beforeAll(async () => {
  anon = newClient();
  [editor, editor2, direcao, adminAal1, inactive] = await Promise.all([
    userClient("editor"),
    userClient("editor"),
    userClient("direcao"),
    userClient("admin"),
    userClient("editor", { active: false }),
  ]);
});

afterAll(async () => {
  const admin = adminClient();
  for (const file of createdFiles) await admin.storage.from(file.bucket).remove([file.path]);
  if (createdNews.length) await admin.from("news").delete().in("id", createdNews);
  for (const id of createdUsers) await deleteTestUser(id);
});

describe("Conteúdos (notícias)", () => {
  let draftId: string;
  let publishedId: string;

  beforeAll(async () => {
    const draft = await editor.client
      .from("news")
      .insert(draftNews("rascunho"))
      .select("id")
      .single();
    expect(draft.error).toBeNull();
    draftId = draft.data!.id;
    createdNews.push(draftId);

    const published = await editor.client
      .from("news")
      .insert({ ...draftNews("publicada"), status: "published" })
      .select("id, published_at, created_by")
      .single();
    expect(published.error).toBeNull();
    publishedId = published.data!.id;
    createdNews.push(publishedId);
    // A autoria e a data de publicação são definidas pela base de dados.
    expect(published.data!.created_by).toBe(editor.id);
    expect(published.data!.published_at).not.toBeNull();
  });

  it("o público só vê notícias publicadas", async () => {
    const { data, error } = await anon.from("news").select("id").in("id", [draftId, publishedId]);
    expect(error).toBeNull();
    expect(data!.map((row) => row.id)).toEqual([publishedId]);
  });

  it("o público não cria, altera nem apaga notícias", async () => {
    const insert = await anon.from("news").insert(draftNews("anonima"));
    expect(insert.error).not.toBeNull();

    const update = await anon
      .from("news")
      .update({ title: "Alterada" })
      .eq("id", publishedId)
      .select();
    expect(update.data ?? []).toHaveLength(0);

    const remove = await anon.from("news").delete().eq("id", publishedId).select();
    expect(remove.data ?? []).toHaveLength(0);
  });

  it("a equipa vê rascunhos", async () => {
    const { data } = await editor2.client.from("news").select("id").eq("id", draftId);
    expect(data).toHaveLength(1);
  });

  it("um editor não consegue forjar a autoria", async () => {
    const { data, error } = await editor.client
      .from("news")
      .insert({ ...draftNews("autoria"), created_by: editor2.id })
      .select("id, created_by")
      .single();
    expect(error).toBeNull();
    createdNews.push(data!.id);
    expect(data!.created_by).toBe(editor.id);
  });

  it("um editor não apaga notícias de outro editor", async () => {
    const { data } = await editor2.client.from("news").delete().eq("id", draftId).select();
    expect(data ?? []).toHaveLength(0);
    const still = await adminClient().from("news").select("id").eq("id", draftId);
    expect(still.data).toHaveLength(1);
  });

  it("a direção apaga notícias de qualquer autor", async () => {
    const extra = await editor.client
      .from("news")
      .insert(draftNews("apagar"))
      .select("id")
      .single();
    createdNews.push(extra.data!.id);
    const { data } = await direcao.client.from("news").delete().eq("id", extra.data!.id).select();
    expect(data).toHaveLength(1);
  });

  it("uma conta desativada não vê rascunhos nem escreve", async () => {
    const read = await inactive.client.from("news").select("id").eq("id", draftId);
    expect(read.data ?? []).toHaveLength(0);
    const insert = await inactive.client.from("news").insert(draftNews("inativa"));
    expect(insert.error).not.toBeNull();
  });
});

describe("Áreas reservadas à direção", () => {
  it("um editor não cria atividades", async () => {
    const { error } = await editor.client.from("activities").insert({
      slug: `int-${run}-atividade`,
      name: "Atividade de teste",
      category: "desporto",
    });
    expect(error).not.toBeNull();
  });

  it("o histórico só é visível para a direção e ninguém o altera", async () => {
    const asEditor = await editor.client.from("audit_logs").select("id").limit(1);
    expect(asEditor.data ?? []).toHaveLength(0);

    const asDirecao = await direcao.client
      .from("audit_logs")
      .select("id, action, table_name")
      .eq("table_name", "news")
      .limit(5);
    expect(asDirecao.error).toBeNull();
    expect(asDirecao.data!.length).toBeGreaterThan(0);

    const tamper = await direcao.client
      .from("audit_logs")
      .delete()
      .eq("id", asDirecao.data![0].id)
      .select();
    expect(tamper.data ?? []).toHaveLength(0);
  });

  it("as mensagens de contacto não são acessíveis ao público nem a editores", async () => {
    const asAnon = await anon.from("contact_messages").select("id").limit(1);
    expect(asAnon.data ?? []).toHaveLength(0);
    const insertAnon = await anon.from("contact_messages").insert({
      name: "Teste",
      email: "teste@exemplo.test",
      subject: "geral",
      message: "Mensagem enviada diretamente à API.",
      consent_at: new Date().toISOString(),
    });
    // O formulário público passa pelo servidor (validação e anti-abuso);
    // a API não aceita inserções diretas.
    expect(insertAnon.error).not.toBeNull();
    const asEditor = await editor.client.from("contact_messages").select("id").limit(1);
    expect(asEditor.data ?? []).toHaveLength(0);
  });
});

describe("Perfis e funções", () => {
  it("ninguém promove a própria conta", async () => {
    const { data } = await editor.client
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", editor.id)
      .select();
    expect(data ?? []).toHaveLength(0);
    const check = await adminClient().from("profiles").select("role").eq("id", editor.id).single();
    expect(check.data!.role).toBe("editor");
  });

  it("um administrador sem verificação em dois passos não altera funções", async () => {
    const { data } = await adminAal1.client
      .from("profiles")
      .update({ role: "direcao" })
      .eq("id", editor2.id)
      .select();
    expect(data ?? []).toHaveLength(0);
  });

  it("um administrador com verificação em dois passos altera funções", async () => {
    const admin = await userClient("admin");
    await elevateToAal2(admin.client);
    const target = await userClient("editor");
    const { data, error } = await admin.client
      .from("profiles")
      .update({ role: "direcao" })
      .eq("id", target.id)
      .select("role")
      .single();
    expect(error).toBeNull();
    expect(data!.role).toBe("direcao");
  });

  it("o público não lista a equipa", async () => {
    const { data } = await anon.from("profiles").select("id").limit(1);
    expect(data ?? []).toHaveLength(0);
  });
});

describe("Funções internas", () => {
  it("o esquema private não está exposto pela API", async () => {
    const { error } = await editor.client
      .schema("private" as "public")
      .rpc("has_min_role" as never, { min_role: "editor" } as never);
    expect(error).not.toBeNull();
  });
});

describe("Armazenamento de imagens", () => {
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
    "base64",
  );
  const privatePath = `testes/${run}/rascunho.png`;
  const publicPath = `testes/${run}/publicada.png`;

  beforeAll(async () => {
    const privateUpload = await editor.client.storage
      .from("media-private")
      .upload(privatePath, png, { contentType: "image/png" });
    expect(privateUpload.error).toBeNull();
    createdFiles.push({ bucket: "media-private", path: privatePath });

    const publicUpload = await editor.client.storage
      .from("media-public")
      .upload(publicPath, png, { contentType: "image/png" });
    expect(publicUpload.error).toBeNull();
    createdFiles.push({ bucket: "media-public", path: publicPath });
  });

  it("o público não descarrega imagens privadas", async () => {
    const { data, error } = await anon.storage.from("media-private").download(privatePath);
    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });

  it("o público vê imagens publicadas pelo endereço público, mas não lista o bucket", async () => {
    const url = anon.storage.from("media-public").getPublicUrl(publicPath).data.publicUrl;
    const response = await fetch(url);
    expect(response.status).toBe(200);

    const { data } = await anon.storage.from("media-public").list(`testes/${run}`);
    expect(data ?? []).toHaveLength(0);
  });

  it("o público não carrega ficheiros", async () => {
    const { error } = await anon.storage
      .from("media-public")
      .upload(`testes/${run}/anonimo.png`, png, { contentType: "image/png" });
    expect(error).not.toBeNull();
  });

  it("só são aceites imagens", async () => {
    const { error } = await editor.client.storage
      .from("media-private")
      .upload(`testes/${run}/script.html`, Buffer.from("<script>alert(1)</script>"), {
        contentType: "text/html",
      });
    expect(error).not.toBeNull();
  });

  it("um editor não apaga ficheiros privados de outro editor", async () => {
    const { data } = await editor2.client.storage.from("media-private").remove([privatePath]);
    expect(data ?? []).toHaveLength(0);
    const still = await adminClient().storage.from("media-private").download(privatePath);
    expect(still.error).toBeNull();
  });

  it("o autor apaga os seus ficheiros privados", async () => {
    const path = `testes/${run}/do-autor.png`;
    await editor.client.storage
      .from("media-private")
      .upload(path, png, { contentType: "image/png" });
    createdFiles.push({ bucket: "media-private", path });
    const { data } = await editor.client.storage.from("media-private").remove([path]);
    expect(data).toHaveLength(1);
  });
});
