// Capturas das propostas da página inicial (Fase 3), para a direção escolher.
// Precisa do site a correr (npm start -- -p 3100). As capturas mostram
// pessoas identificáveis, por isso ficam em capturas-propostas/ (fora do git).
import { mkdirSync } from "node:fs";
import { chromium, devices } from "playwright";

const base = process.env.BASE_URL ?? "http://localhost:3100";
const escala = Number(process.env.ESCALA ?? 2);
const propostas = (process.argv[2] ?? "a,b").split(",");
mkdirSync("capturas-propostas", { recursive: true });

const browser = await chromium.launch();
const formatos = [
  ["computador", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: escala }],
  ["telemovel", { ...devices["Pixel 7"] }],
];
for (const proposta of propostas) {
  for (const [nome, opcoes] of formatos) {
    const context = await browser.newContext(opcoes);
    const page = await context.newPage();
    await page.goto(`${base}/propostas/${proposta}`, { waitUntil: "networkidle" });
    const ficheiro = `capturas-propostas/proposta-${proposta}-${nome}.png`;
    await page.screenshot({ path: ficheiro, fullPage: true });
    console.log(ficheiro);
    await context.close();
  }
}
await browser.close();
