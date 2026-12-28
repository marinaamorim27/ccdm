import type { BrowserContext, Locator, Page } from "@playwright/test";

/** Pedido de uma Server Action, tal como o browser o enviou. */
export type CapturedAction = { url: string; headers: Record<string, string>; body: Buffer };

/**
 * Executa `trigger` (por exemplo, carregar em "Guardar") e apanha o pedido da
 * Server Action sem o deixar chegar ao servidor. Serve para repetir o mesmo
 * pedido com a sessão de outra pessoa e provar que o servidor o recusa, em vez
 * de confiar apenas em o botão estar escondido.
 */
export async function captureAction(
  page: Page,
  trigger: () => Promise<void>,
  edit?: (body: string) => string,
): Promise<CapturedAction> {
  let resolveCapture!: (value: CapturedAction) => void;
  const captured = new Promise<CapturedAction>((resolve) => {
    resolveCapture = resolve;
  });
  await page.route("**/*", async (route) => {
    const request = route.request();
    if (request.method() === "POST" && request.headers()["next-action"]) {
      const raw = request.postDataBuffer() ?? Buffer.alloc(0);
      const body = edit ? Buffer.from(edit(raw.toString("utf8")), "utf8") : raw;
      const headers = { ...request.headers() };
      delete headers["content-length"];
      delete headers.cookie;
      resolveCapture({ url: request.url(), headers, body });
      await route.abort();
      return;
    }
    await route.continue();
  });
  await trigger();
  const result = await captured;
  await page.unrouteAll({ behavior: "ignoreErrors" });
  return result;
}

/** Repete o pedido com as cookies de `context` (outra pessoa). */
export async function replayAction(context: BrowserContext, action: CapturedAction) {
  return context.request.post(action.url, {
    headers: action.headers,
    data: action.body,
    maxRedirects: 0,
  });
}

/**
 * Carrega num botão e espera que o servidor responda à ação. Para "Subir" e
 * "Descer", em que o ecrã muda antes de ficar gravado.
 */
export async function clickAndSave(page: Page, button: Locator): Promise<void> {
  const response = page.waitForResponse(
    (candidate) =>
      candidate.request().method() === "POST" &&
      Boolean(candidate.request().headers()["next-action"]),
  );
  const log: string[] = [];
  const start = Date.now();
  const note = (text: string) => log.push(`${Date.now() - start} ${text}`);
  page.on("framenavigated", (frame) => note(`navegou ${frame.url()}`));
  page.on("console", (message) =>
    note(`consola ${message.type()} ${message.text().slice(0, 600)}`),
  );
  page.on("pageerror", (error) => note(`erro ${error.message.slice(0, 600)}`));
  page.on("request", (request) => {
    if (request.isNavigationRequest() || request.method() === "POST")
      note(`pedido ${request.method()} ${request.url()}`);
  });
  page.on("requestfailed", (request) =>
    note(`falhou ${request.method()} ${request.url()} ${request.failure()?.errorText}`),
  );
  page.on("response", (response) => {
    if (response.status() >= 300) note(`${response.status()} ${response.url()}`);
  });
  await page.evaluate(() => Object.assign(window, { marca: true }));
  await button.click();
  note("clique");
  const answer = await response;
  const ended = await Promise.race([
    answer.finished().then(() => true),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 10_000)),
  ]);
  if (ended) return;
  const body = await Promise.race([
    answer.text().then(
      (text) => `corpo com ${text.length}: …${text.slice(-300)}`,
      (error) => `corpo com erro: ${error}`,
    ),
    new Promise<string>((resolve) => setTimeout(() => resolve("sem corpo"), 3_000)),
  ]);
  const entries = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .slice(-6)
      .map((entry) => {
        const { name, startTime, responseEnd } = entry as PerformanceResourceTiming;
        return `${name.slice(-60)} ${Math.round(startTime)}-${Math.round(responseEnd)}`;
      }),
  );
  throw new Error(
    `DIAGNÓSTICO: marca=${await page.evaluate(() => "marca" in window)} ${body}\n${log.join("\n")}\n${entries.join("\n")}`,
  );
}
