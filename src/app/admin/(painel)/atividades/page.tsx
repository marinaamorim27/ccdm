import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SavedNotice } from "@/components/admin/saved-notice";
import { MoveButtons } from "@/components/admin/move-buttons";
import { StatusBadge } from "@/components/admin/status-badge";
import { ActivityStatus } from "@/components/site/activity-status";
import { moveActivity } from "@/lib/admin/activities/actions";
import { listActivitiesAdmin } from "@/lib/admin/activities/queries";
import { hasMinRole } from "@/lib/auth/roles";
import { requireStaff } from "@/lib/auth/session";
import { CATEGORY_LABEL } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Atividades", robots: { index: false, follow: false } };

export default function ActivitiesPage(props: PageProps<"/admin/atividades">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-4xl px-4 py-8 lg:px-8">
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <List searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function List({
  searchParams,
}: {
  searchParams: PageProps<"/admin/atividades">["searchParams"];
}) {
  const session = await requireStaff("editor");
  const canEdit = hasMinRole(session.role, "direcao");
  const [params, activities] = await Promise.all([
    searchParams,
    createClient().then(listActivitiesAdmin),
  ]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Atividades</h1>
        {canEdit ? (
          <Link
            href="/admin/atividades/nova"
            className="inline-flex min-h-11 items-center bg-ink px-5 font-semibold text-white"
          >
            Nova atividade
          </Link>
        ) : null}
      </div>
      <p className="mt-2 text-muted">
        {canEdit
          ? "A ordem desta lista é a ordem da página «Atividades» do site."
          : "Abra uma atividade para gerir os seus horários."}
      </p>
      <SavedNotice value={params.guardado} />
      {params.eliminada === "1" ? (
        <p role="status" className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          Atividade eliminada.
        </p>
      ) : null}
      {activities.length === 0 ? (
        <p className="mt-8">Ainda não há atividades.</p>
      ) : (
        <ul className="mt-6 border-t border-ink/15">
          {activities.map((activity, index) => (
            <li
              key={activity.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 py-3"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Link
                  href={`/admin/atividades/${activity.id}`}
                  className="font-semibold break-words underline-offset-4 hover:underline"
                >
                  {activity.name}
                </Link>
                <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="text-muted">{CATEGORY_LABEL[activity.category]}</span>
                  <ActivityStatus status={activity.operatingStatus} tone="paper" />
                  <StatusBadge status={activity.display} />
                </span>
              </div>
              {canEdit ? (
                <MoveButtons
                  id={activity.id}
                  label={activity.name}
                  action={moveActivity}
                  first={index === 0}
                  last={index === activities.length - 1}
                />
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
