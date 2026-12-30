// Capturas do site público (computador e telemóvel), para rever o aspeto.
// Usam os dados de exemplo do Supabase local e mostram pessoas identificáveis,
// por isso ficam em capturas-site/ (fora do git).
// Uso: npm run capturas -- [caminhos separados por vírgulas]   (ex.: /,/agenda)
// Variáveis: BASE_URL (predefinido http://localhost:3100), ESCALA (predefinido 2).
// Para o painel: CAPTURA_EMAIL e CAPTURA_SENHA de uma conta do Supabase LOCAL.
import { mkdirSync } from "node:fs";
import nextEnv from "@next/env";
import { createClient } from "@supabase/supabase-js";
import { chromium, devices } from "playwright";

nextEnv.loadEnvConfig(process.cwd());

/** Cookies de sessão no formato do @supabase/ssr, para capturar o painel. */
async function cookiesDeSessao() {
  const { CAPTURA_EMAIL: email, CAPTURA_SENHA: password } = process.env;
  if (!email || !password) return [];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url ?? "")) {
    throw new Error("As capturas com sessão só funcionam com o Supabase local.");
  }
  const supabase = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const name = `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;
  const value = `base64-${Buffer.from(JSON.stringify(data.session)).toString("base64url")}`;
  const { hostname } = new URL(base);
  const partes = value.length <= 3180 ? [[name, value]] : [];
  for (let i = 0; value.length > 3180 && i * 3180 < value.length; i++) {
    partes.push([`${name}.${i}`, value.slice(i * 3180, (i + 1) * 3180)]);
  }
  return partes.map(([n, v]) => ({ name: n, value: v, domain: hostname, path: "/" }));
}

const base = process.env.BASE_URL ?? "http://localhost:3100";
const escala = Number(process.env.ESCALA ?? 2);
const caminhos = (process.argv[2] ?? "/").split(",");
mkdirSync("capturas-site", { recursive: true });

const nome = (caminho) => (caminho === "/" ? "inicio" : caminho.slice(1).replaceAll("/", "-"));
const cookies = await cookiesDeSessao();
const browser = await chromium.launch();
const formatos = [
  ["computador", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: escala }],
  ["telemovel", { ...devices["Pixel 7"] }],
];
for (const [formato, opcoes] of formatos) {
  const context = await browser.newContext(opcoes);
  if (cookies.length > 0) await context.addCookies(cookies);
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
