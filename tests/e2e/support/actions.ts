import { expect, type BrowserContext, type Locator, type Page } from "@playwright/test";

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
 *
 * Basta a resposta começar: a ação grava antes de o servidor a enviar. Não se
 * espera por `finished()`, porque o Next atualiza a página assim que recebe os
 * dados e o browser pode dar o resto por cancelado, sem nunca anunciar o fim.
 */
export async function clickAndSave(page: Page, button: Locator): Promise<void> {
  const response = page.waitForResponse(
    (candidate) =>
      candidate.request().method() === "POST" &&
      Boolean(candidate.request().headers()["next-action"]),
  );
  await button.click();
  expect((await response).status()).toBe(200);
}
