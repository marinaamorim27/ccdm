import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Larguras verificadas: telemóvel, tablet, portátil e ecrã grande. */
export const WIDTHS = [360, 768, 1280, 1920] as const;

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/**
 * Corre o axe na página e falha com a lista das violações graves ou críticas
 * (regra, elementos e ajuda), para se perceber logo o que corrigir.
 */
export async function expectNoA11yViolations(page: Page, context: string) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  const report = serious.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help}\n` +
      v.nodes
        .slice(0, 5)
        .map((n) => `    ${n.target.join(" ")} — ${n.failureSummary?.split("\n")[1] ?? ""}`)
        .join("\n"),
  );
  expect.soft(report, `Acessibilidade em ${context}`).toEqual([]);
}
