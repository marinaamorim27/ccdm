import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Fora do Next, 'use cache' é só uma string; as funções de cache não fazem nada.
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

import { hasResults } from "@/lib/admin/results/queries";
import { getActivity } from "@/lib/data/public";
import type { Database } from "@/lib/supabase/database.types";
import { adminClient, createTestUser, deleteTestUser, supabaseUrl } from "../support/supabase";

type Client = SupabaseClient<Database>;

const run = randomUUID().slice(0, 8);
let direcao: { client: Client; id: string };
let activity: { id: string; slug: string };
let teamId: string;
let emptyActivityId: string;

beforeAll(async () => {
  const email = `int-estrutura-${run}@exemplo.test`;
  const password = `Macieira-${run}1`;
  const user = await createTestUser(email, password, { role: "direcao" });
  const client = createClient<Database>(
    supabaseUrl(),
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  direcao = { client, id: user.id };

  const admin = adminClient();
  const published = {
    status: "published" as const,
    published_at: new Date(Date.now() - 60_000).toISOString(),
  };
  const { data: activities, error: activityError } = await admin
    .from("activities")
    .insert([
      { name: `Estrutura ${run}`, slug: `estrutura-${run}`, category: "desporto", ...published },
      {
        name: `Sem resultados ${run}`,
        slug: `sem-resultados-${run}`,
        category: "desporto",
        status: "draft",
        published_at: null,
      },
    ])
    .select("id, slug, name");
  if (activityError) throw activityError;
  activity = activities.find((a) => a.name.startsWith("Estrutura"))!;
  emptyActivityId = activities.find((a) => a.name.startsWith("Sem"))!.id;

  const { data: team, error: teamError } = await admin
    .from("teams")
    .insert({ activity_id: activity.id, name: `Seniores ${run}` })
    .select("id")
    .single();
  if (teamError) throw teamError;
  teamId = team.id;

  // 6 resultados publicados (dias 1 a 6) e 1 rascunho (o mais recente).
  const rows = [1, 2, 3, 4, 5, 6].map((day) => ({
    team_id: teamId,
    played_on: `2026-11-0${day}`,
    opponent: `Adversário ${day}`,
    score_for: day,
    score_against: 0,
    ...published,
  }));
  const { error: resultError } = await admin.from("results").insert([
    ...rows,
    {
      team_id: teamId,
      played_on: "2026-11-09",
      opponent: "Rascunho",
      score_for: 9,
      score_against: 9,
      status: "draft",
    },
  ]);
  if (resultError) throw resultError;
});

afterAll(async () => {
  await adminClient().from("activities").delete().like("name", `%${run}`);
  if (direcao) await deleteTestUser(direcao.id);
});

describe("regras da estrutura", () => {
  it("getActivity devolve os resultados publicados, do mais recente para o mais antigo", async () => {
    const detail = await getActivity(activity.slug);
    expect(detail?.results.map((r) => r.opponent)).toEqual([
      "Adversário 6",
      "Adversário 5",
      "Adversário 4",
      "Adversário 3",
      "Adversário 2",
      "Adversário 1",
    ]);
    expect(detail?.results[0]).toMatchObject({ score: "6–0", team: `Seniores ${run}` });
  });

  it("deleteActivity recusa quando há resultados", async () => {
    expect(await hasResults(direcao.client, { activityId: activity.id })).toBe(true);
    expect(await hasResults(direcao.client, { activityId: emptyActivityId })).toBe(false);
    const { data } = await adminClient().from("activities").select("id").eq("id", activity.id);
    expect(data).toHaveLength(1);
  });

  it("deleteTeam recusa quando há resultados", async () => {
    expect(await hasResults(direcao.client, { teamId })).toBe(true);
    const { data } = await adminClient().from("teams").select("id").eq("id", teamId);
    expect(data).toHaveLength(1);
  });
});
