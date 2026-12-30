import "server-only";
import { displayStatus, type DisplayStatus } from "@/lib/admin/status";
import { createClient } from "@/lib/supabase/server";

export type RecentItem = { id: string; title: string; status: DisplayStatus; href: string };

/** Últimos conteúdos editados (lidos com a sessão do utilizador, sujeitos ao RLS). */
export async function recentContent(
  limit = 5,
): Promise<{ news: RecentItem[]; events: RecentItem[] }> {
  const supabase = await createClient();
  const now = new Date();
  const [news, events] = await Promise.all([
    supabase
      .from("news")
      .select("id, title, status, published_at")
      .order("updated_at", { ascending: false })
      .limit(limit),
    supabase
      .from("events")
      .select("id, title, status, published_at")
      .order("updated_at", { ascending: false })
      .limit(limit),
  ]);
  const map =
    (base: string) =>
    (row: {
      id: string;
      title: string;
      status: "draft" | "published" | "archived";
      published_at: string | null;
    }) => ({
      id: row.id,
      title: row.title,
      status: displayStatus(row.status, row.published_at, now),
      href: `${base}/${row.id}`,
    });
  return {
    news: (news.data ?? []).map(map("/admin/noticias")),
    events: (events.data ?? []).map(map("/admin/eventos")),
  };
}
