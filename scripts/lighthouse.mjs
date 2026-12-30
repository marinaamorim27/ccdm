// Mede o site com o Lighthouse (perfil de telemóvel) contra o build local.
//
//   npm run build && npm run start -- -p 3100   (noutra janela)
//   npm run lighthouse
//
// Cada página é medida 3 vezes e conta a mediana (como recomenda a
// documentação do Lighthouse: uma medição isolada varia com a carga da máquina).
// Sai com código 1 se alguma mediana ficar abaixo de 90. Não entra no CI:
// os valores dependem da máquina e são para comparar antes de publicar.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.LIGHTHOUSE_BASE_URL ?? "http://localhost:3100";
const MIN = 90;
const RUNS = Number(process.env.LIGHTHOUSE_RUNS ?? 3);
// LIGHTHOUSE_PATHS="/,/noticias" escolhe as páginas. Sem ela, mede as do build local, que incluem
// detalhes dos dados de exemplo (não existem no site publicado).
const DEFAULT_PATHS = [
  "/",
  "/noticias",
  "/noticias/teatro-exemplo",
  "/agenda",
  "/atividades",
  "/galeria",
  "/galeria/treinos-exemplo",
  "/contactos",
];
const PATHS = process.env.LIGHTHOUSE_PATHS
  ? process.env.LIGHTHOUSE_PATHS.split(",").map((path) => path.trim())
  : DEFAULT_PATHS;
const CATEGORIES = {
  performance: "Desempenho",
  accessibility: "Acessibilidade",
  "best-practices": "Boas práticas",
  seo: "SEO",
};

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/** Uma medição: pontuação (0–100) de cada categoria. */
function measure(path) {
  const output = join(dir, "relatorio.json");
  execFileSync(
    "npx",
    [
      "--yes",
      "lighthouse@13",
      `${BASE}${path}`,
      "--quiet",
      "--form-factor=mobile",
      "--output=json",
      `--output-path=${output}`,
      `--only-categories=${Object.keys(CATEGORIES).join(",")}`,
      `--chrome-path=${chromePath}`,
      "--chrome-flags=--headless=new --no-sandbox",
    ],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  const report = JSON.parse(readFileSync(output, "utf8"));
  return Object.fromEntries(
    Object.keys(CATEGORIES).map((key) => [
      key,
      Math.round((report.categories[key]?.score ?? 0) * 100),
    ]),
  );
}

const chromePath = process.env.CHROME_PATH ?? chromium.executablePath();
const dir = mkdtempSync(join(tmpdir(), "lighthouse-"));
const rows = [];
let failed = false;

try {
  for (const path of PATHS) {
    const runs = [];
    for (let run = 0; run < RUNS; run++) runs.push(measure(path));
    const scores = Object.keys(CATEGORIES).map((key) => median(runs.map((r) => r[key])));
    if (scores.some((score) => score < MIN)) failed = true;
    rows.push([path, ...scores]);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(`Mediana de ${RUNS} medições por página.\n`);
const header = ["Página", ...Object.values(CATEGORIES)];
console.log(`| ${header.join(" | ")} |`);
console.log(`| ${header.map(() => "---").join(" | ")} |`);
for (const row of rows) console.log(`| ${row.join(" | ")} |`);
if (failed) {
  console.error(`\nHá categorias abaixo de ${MIN}.`);
  process.exit(1);
}
