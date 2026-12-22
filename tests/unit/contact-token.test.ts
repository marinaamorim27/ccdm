import { describe, expect, it } from "vitest";
import { checkFormToken, hashIp, signFormToken } from "@/lib/contact/token";

const secret = "segredo-de-teste-com-comprimento-suficiente";
const t0 = new Date("2027-01-10T10:00:00Z").getTime();

describe("código de tempo do formulário", () => {
  it("aceita depois do tempo mínimo", () => {
    const token = signFormToken(secret, t0);
    expect(checkFormToken(secret, token, t0 + 5_000, 3)).toBe("ok");
  });

  it("recusa envios demasiado rápidos", () => {
    const token = signFormToken(secret, t0);
    expect(checkFormToken(secret, token, t0 + 1_000, 3)).toBe("too-fast");
  });

  it("recusa códigos alterados, de outro segredo ou malformados", () => {
    const token = signFormToken(secret, t0);
    const [ts, mac] = token.split(".");
    expect(checkFormToken(secret, `${Number(ts) - 60_000}.${mac}`, t0 + 5_000, 3)).toBe("invalid");
    expect(checkFormToken("outro-segredo-qualquer-bem-comprido", token, t0 + 5_000, 3)).toBe(
      "invalid",
    );
    expect(checkFormToken(secret, "lixo", t0, 3)).toBe("invalid");
    expect(checkFormToken(secret, "", t0, 3)).toBe("invalid");
  });

  it("recusa códigos com mais de um dia (formulário esquecido aberto)", () => {
    const token = signFormToken(secret, t0);
    expect(checkFormToken(secret, token, t0 + 25 * 3_600_000, 3)).toBe("expired");
  });
});

describe("hashIp", () => {
  it("é estável, não contém o IP e depende do segredo", () => {
    const a = hashIp(secret, "203.0.113.7");
    expect(a).toBe(hashIp(secret, "203.0.113.7"));
    expect(a).not.toContain("203.0.113.7");
    expect(a).not.toBe(hashIp("outro-segredo-qualquer-bem-comprido", "203.0.113.7"));
    expect(a.length).toBeLessThanOrEqual(128);
  });
});
