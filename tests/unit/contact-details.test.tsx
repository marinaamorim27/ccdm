import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContactDetails } from "@/components/site/contact-details";

const render = (contacts: Parameters<typeof ContactDetails>[0]["contacts"]) =>
  renderToStaticMarkup(createElement(ContactDetails, { contacts, tone: "paper" }));

describe("ContactDetails", () => {
  it("junta as redes sociais num grupo e mostra o nome em vez do endereço", () => {
    const html = render([
      {
        kind: "social",
        label: "Rede A",
        value: "a.example/clube/",
        href: "https://a.example/clube/",
      },
      { kind: "email", label: "Email", value: "x@example.com", href: "mailto:x@example.com" },
      {
        kind: "social",
        label: "Rede B",
        value: "b.example/clube/",
        href: "https://b.example/clube/",
      },
    ]);
    expect(html.match(/Redes sociais/g)).toHaveLength(1);
    expect(html).toMatch(/href="https:\/\/a\.example\/clube\/"[^>]*>Rede A</);
    expect(html).toMatch(/>Rede B</);
    expect(html).not.toContain(">a.example/clube/<");
    expect(html).toContain(">x@example.com<");
  });

  it("sem redes sociais não mostra o grupo", () => {
    expect(render([{ kind: "phone", label: "Telefone", value: "000" }])).not.toContain("Redes");
  });
});
