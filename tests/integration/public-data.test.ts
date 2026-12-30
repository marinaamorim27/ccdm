import { describe, expect, it, vi } from "vitest";

// Fora do Next, 'use cache' é só uma string; as funções de cache não fazem nada.
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

import {
  getActivity,
  getEvent,
  getGallery,
  getHomeContent,
  getNews,
  getPage,
  listActivities,
  listBoard,
  listContacts,
  listGalleries,
  listNews,
  listPastEvents,
  listUpcomingEvents,
} from "@/lib/data/public";
import { adminClient } from "../support/supabase";

// Depende dos dados de exemplo de supabase/seed.sql (`npx supabase db reset`).
describe("leituras públicas (só conteúdo publicado)", () => {
  it("atividades: rascunhos ficam de fora; planeadas mantêm o estado", async () => {
    const activities = await listActivities();
    const names = activities.map((a) => a.name);
    expect(names.some((n) => n.startsWith("Futsal"))).toBe(false);
    expect(activities.find((a) => a.slug === "atletismo")?.operatingStatus).toBe("planeada");
    expect(await getActivity("futsal-exemplo")).toBeNull();
  });

  it("atividade: horários publicados, equipas e só responsáveis públicos", async () => {
    const activity = await getActivity("futebol-senior");
    expect(activity).not.toBeNull();
    expect(activity!.schedules.map((s) => s.weekday)).toEqual(["Terça-feira", "Quinta-feira"]);
    expect(activity!.schedules[0]).toMatchObject({ start: "20:00", end: "21:30" });
    expect(activity!.teams.length).toBe(1);
    expect(activity!.staff.map((s) => s.name)).toEqual(["Responsável público (exemplo)"]);
    const players = activity!.sections.find((s) => s.title === "Jogadores");
    expect(players?.items.map((item) => item.title)).toEqual(["Jogador autorizado (exemplo)"]);
    expect(activity!.photo?.src).toContain("/media-public/exemplo/futebol-22.webp");
    expect(activity!.upcomingEvents.length).toBeGreaterThan(0);
  });

  it("agenda: próximos eventos por ordem, sem rascunhos; passados à parte", async () => {
    const upcoming = await listUpcomingEvents();
    expect(upcoming.length).toBe(2);
    expect(upcoming.some((e) => e.title.includes("rascunho"))).toBe(false);
    expect(upcoming[0].startsAt <= upcoming[1].startsAt).toBe(true);
    const past = await listPastEvents();
    expect(past.length).toBe(1);
    expect(await getEvent("evento-rascunho")).toBeNull();
  });

  it("destaque: o evento escolhido, enquanto não passar; sem escolha, o próximo", async () => {
    const events = adminClient().from("events");
    const feature = async (slug: string, on: boolean) => {
      const { error } = await adminClient()
        .from("events")
        .update({ is_featured: on })
        .eq("slug", slug);
      if (error) throw error;
    };
    const featured = async () => {
      const { featured: shown } = await getHomeContent();
      return shown.kind === "event" ? shown.item.slug : shown.kind;
    };
    const [next, later] = (await listUpcomingEvents()).map((e) => e.slug);
    const past = (await listPastEvents())[0].slug;
    try {
      expect(await featured()).toBe(next);
      await feature(later, true);
      expect(await featured()).toBe(later);
      await feature(past, true);
      expect(await featured()).toBe(next);
      await feature("evento-rascunho", true);
      expect(await featured()).toBe(next);
    } finally {
      const { error } = await events.update({ is_featured: false }).eq("is_featured", true);
      if (error) throw error;
    }
  });

  it("notícias: total, página vazia e rascunhos", async () => {
    const page1 = await listNews(1);
    expect(page1.total).toBe(3);
    expect(page1.items[0].publishedAt >= page1.items[1].publishedAt).toBe(true);
    expect((await listNews(99)).items).toEqual([]);
    expect(await getNews("noticia-rascunho")).toBeNull();
    expect(await getNews("noticia-agendada")).toBeNull();
  });

  it("galeria com as imagens por ordem e texto alternativo", async () => {
    expect((await listGalleries()).length).toBe(1);
    const gallery = await getGallery("treinos-exemplo");
    expect(gallery?.items.length).toBe(3);
    expect(gallery?.items.every((i) => i.alt.length > 0)).toBe(true);
  });

  it("páginas institucionais, contactos e direção", async () => {
    expect((await getPage("historia"))?.title).toContain("(exemplo)");
    expect(await getPage("missao")).toBeNull();
    const contacts = await listContacts();
    expect(contacts.length).toBe(3);
    expect(contacts.find((c) => c.kind === "email")?.href).toMatch(/^mailto:/);
    expect((await listBoard()).map((b) => b.name)).toEqual(["Membro público (exemplo)"]);
  });

  it("página inicial: o destaque é o próximo evento", async () => {
    const home = await getHomeContent();
    expect(home.featured.kind).toBe("event");
    expect(home.events.length).toBe(2);
    expect(home.news.length).toBe(3);
  });
});
