import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyTurnstile } from "@/lib/contact/turnstile";

afterEach(() => vi.unstubAllGlobals());

function stubFetch(response: unknown, ok = true) {
  const fetchMock = vi.fn().mockResolvedValue({ ok, json: async () => response });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("verifyTurnstile", () => {
  it("aceita quando a Cloudflare confirma e envia o segredo, o token e o IP", async () => {
    const fetchMock = stubFetch({ success: true });
    expect(await verifyTurnstile("segredo", "token-do-widget", "203.0.113.7")).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    const body = init.body as URLSearchParams;
    expect(body.get("secret")).toBe("segredo");
    expect(body.get("response")).toBe("token-do-widget");
    expect(body.get("remoteip")).toBe("203.0.113.7");
  });

  it("recusa quando a Cloudflare não confirma, responde com erro ou falha a ligação", async () => {
    stubFetch({ success: false });
    expect(await verifyTurnstile("segredo", "t", null)).toBe(false);
    stubFetch({ success: true }, false);
    expect(await verifyTurnstile("segredo", "t", null)).toBe(false);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("sem rede")));
    expect(await verifyTurnstile("segredo", "t", null)).toBe(false);
  });

  it("sem token não chega a contactar a Cloudflare", async () => {
    const fetchMock = stubFetch({ success: true });
    expect(await verifyTurnstile("segredo", undefined, null)).toBe(false);
    expect(await verifyTurnstile("segredo", "", null)).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
