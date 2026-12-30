// Carrega as fotografias de exemplo no Storage do Supabase LOCAL, nos caminhos
// usados por supabase/seed.sql. Origem: fotografias-locais/ (fora do git).
// As imagens são convertidas em WebP sem metadados (o sharp não copia EXIF
// nem a localização GPS).
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const { hostname } = new URL(url);
if (hostname !== "127.0.0.1" && hostname !== "localhost") {
  console.error("Este script só carrega fotografias no Supabase local.");
  process.exit(1);
}

const ORIGEM = "fotografias-locais";
const FOTOS = { "1.jpg": "tenis-de-mesa", "2.jpg": "futebol-22", "3.jpg": "futebol-lance" };

if (!existsSync(ORIGEM)) {
  console.log(`Sem a pasta ${ORIGEM}: o site local fica sem fotografias.`);
  process.exit(0);
}

const supabase = createClient(url, process.env.SUPABASE_SECRET_KEY ?? "", {
  auth: { persistSession: false, autoRefreshToken: false },
});

for (const [ficheiro, nome] of Object.entries(FOTOS)) {
  const origem = `${ORIGEM}/${ficheiro}`;
  if (!existsSync(origem)) continue;
  const { data, info } = await sharp(origem)
    .rotate()
    .resize({ width: 1600, height: 2000, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer({ resolveWithObject: true });
  const { error } = await supabase.storage
    .from("media-public")
    .upload(`exemplo/${nome}.webp`, data, { contentType: "image/webp", upsert: true });
  if (error) {
    console.error(`${nome}: ${error.message}`);
    process.exit(1);
  }
  console.log(`exemplo/${nome}.webp ${info.width}×${info.height}`);
}
