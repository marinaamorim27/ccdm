// Prepara as fotografias das propostas visuais (Fase 3).
// Origem: fotografias-locais/ (fora do git: mostram pessoas identificáveis).
// Saída: public/propostas/fotos/ (fora do git), em WebP, sem metadados
// (o sharp não copia EXIF nem a localização GPS, a não ser que se peça).
import { existsSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const ORIGEM = "fotografias-locais";
const DESTINO = "public/propostas/fotos";
const FOTOS = { "1.jpg": "tenis-de-mesa", "2.jpg": "futebol-22", "3.jpg": "futebol-lance" };

if (!existsSync(ORIGEM)) {
  console.log(`Sem a pasta ${ORIGEM}: as propostas ficam sem fotografias.`);
  process.exit(0);
}
mkdirSync(DESTINO, { recursive: true });

for (const [ficheiro, nome] of Object.entries(FOTOS)) {
  const origem = `${ORIGEM}/${ficheiro}`;
  if (!existsSync(origem)) continue;
  for (const [largura, sufixo] of [
    [1600, ""],
    [800, "-800"],
  ]) {
    const info = await sharp(origem)
      .rotate()
      .resize({ width: largura, withoutEnlargement: true })
      .webp({ quality: 78 })
      .toFile(`${DESTINO}/${nome}${sufixo}.webp`);
    console.log(`${nome}${sufixo}.webp ${info.width}×${info.height}`);
  }
}
