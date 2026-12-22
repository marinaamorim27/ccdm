// Capturas do site público (computador e telemóvel), para rever o aspeto.
// Usam os dados de exemplo do Supabase local e mostram pessoas identificáveis,
// por isso ficam em capturas-site/ (fora do git).
// Uso: npm run capturas -- [caminhos separados por vírgulas]   (ex.: /,/agenda)
// Variáveis: BASE_URL (predefinido http://localhost:3100), ESCALA (predefinido 2).
import { mkdirSync } from "node:fs";
import { chromium, devices } from "playwright";

const base = process.env.BASE_URL ?? "http://localhost:3100";
const escala = Number(process.env.ESCALA ?? 2);
const caminhos = (process.argv[2] ?? "/").split(",");
mkdirSync("capturas-site", { recursive: true });

const nome = (caminho) => (caminho === "/" ? "inicio" : caminho.slice(1).replaceAll("/", "-"));
const browser = await chromium.launch();
const formatos = [
  ["computador", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: escala }],
  ["telemovel", { ...devices["Pixel 7"] }],
];
for (const [formato, opcoes] of formatos) {
  const context = await browser.newContext(opcoes);
  const page = await context.newPage();
  for (const caminho of caminhos) {
    await page.goto(`${base}${caminho}`, { waitUntil: "networkidle" });
    const ficheiro = `capturas-site/${nome(caminho)}-${formato}.png`;
    await page.screenshot({ path: ficheiro, fullPage: true });
    await page.screenshot({ path: ficheiro.replace(".png", "-topo.png") });
    console.log(ficheiro);
  }
  await context.close();
}
await browser.close();
