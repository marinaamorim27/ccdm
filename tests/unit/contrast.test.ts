import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Lê os tokens de cor de globals.css e confirma o contraste WCAG AA:
 * 4,5:1 para texto normal e 3:1 para texto grande e elementos gráficos.
 */
const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
const tokens = Object.fromEntries(
  [...css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map(([, name, hex]) => [name, hex]),
);

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const color = (name: string) => {
  const value = name === "white" ? "#ffffff" : tokens[name];
  if (!value) throw new Error(`Token --color-${name} em falta`);
  return value;
};

describe("contraste dos tokens de cor", () => {
  const textPairs: [string, string][] = [
    ["ink", "paper"],
    ["muted", "paper"],
    ["accent-ink", "paper"],
    ["on-night", "night"],
    ["on-night-muted", "night"],
    ["paper-deep", "night"],
    ["white", "accent"],
  ];
  for (const [fg, bg] of textPairs) {
    it(`${fg} sobre ${bg} ≥ 4,5:1`, () => {
      expect(ratio(color(fg), color(bg))).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("títulos em tom de areia sobre o vermelho ≥ 3:1 (texto grande)", () => {
    expect(ratio(color("paper-deep"), color("accent"))).toBeGreaterThanOrEqual(3);
  });

  it("vermelho sobre o fundo escuro ≥ 3:1 (texto grande e grafismo)", () => {
    expect(ratio(color("accent-on-night"), color("night"))).toBeGreaterThanOrEqual(3);
  });

  it("símbolo da neve ≥ 3:1 sobre o fundo escuro e o claro", () => {
    for (const background of ["night", "on-night"])
      expect(ratio(color("snow-button"), color(background))).toBeGreaterThanOrEqual(3);
  });
});
