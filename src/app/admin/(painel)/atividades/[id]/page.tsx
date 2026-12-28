import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActivityForm } from "@/components/admin/activity-form";
import { SchedulesSection, StaffSection, TeamsSection } from "@/components/admin/activity-sections";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { PageSections } from "@/components/admin/page-sections";
import { StatusBadge } from "@/components/admin/status-badge";
import { deleteActivity } from "@/lib/admin/activities/actions";
import { getActivityAdmin } from "@/lib/admin/activities/queries";
import { locationOptions } from "@/lib/admin/events/queries";
import { isUuid } from "@/lib/admin/fields";
import { personOptions } from "@/lib/admin/people/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatNewsDate, isoToLisbonInput } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Atividade", robots: { index: false, follow: false } };

export default function EditActivityPage(props: PageProps<"/admin/atividades/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/atividades" className="underline underline-offset-4">
        Voltar às atividades
      </Link>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Editor params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

const NOTICES: Record<string, { added: string; removed: string }> = {
  equipa: { added: "Equipa acrescentada.", removed: "Equipa eliminada." },
  horario: { added: "Horário acrescentado.", removed: "Horário eliminado." },
  separador: { added: "Separador acrescentado.", removed: "Separador eliminado." },
  elemento: { added: "Acrescentado à lista.", removed: "Eliminado da lista." },
  responsavel: { added: "Responsável acrescentado.", removed: "Responsável retirado." },
};

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

async function Editor({
  params,
  searchParams,
}: Pick<PageProps<"/admin/atividades/[id]">, "params" | "searchParams">) {
  const session = await requireStaff("editor");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [activity, locations] = await Promise.all([
    getActivityAdmin(supabase, session, id),
    locationOptions(supabase),
  ]);
  if (!activity) notFound();
  // A lista de pessoas só é lida por quem pode escolher responsáveis.
  const people = activity.canEdit ? await personOptions(supabase) : [];
  const notice = NOTICES[String(query.acrescentado ?? query.eliminado ?? "")];
  const noticeText = notice ? (query.acrescentado ? notice.added : notice.removed) : null;

  const publishedLabel = activity.publishedAt
    ? `${formatNewsDate(activity.publishedAt)}, ${isoToLisbonInput(activity.publishedAt).time}`
    : null;
  const { counts } = activity;

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold break-words">{activity.name}</h1>
        <StatusBadge status={activity.display} />
      </div>
      {activity.display === "publicado" ? (
        <p className="mt-2">
          <a
            href={`/atividades/${activity.slug}`}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            Ver no site<span className="sr-only"> (abre num novo separador)</span>
          </a>
        </p>
      ) : null}
      {noticeText ? (
        <p role="status" className="mt-4 border-l-4 border-ink bg-white px-4 py-3">
          {noticeText}
        </p>
      ) : null}
      <div className="mt-6">
        <ActivityForm
          canEdit={activity.canEdit}
          locations={locations}
          initial={{
            id: activity.id,
            values: {
              name: activity.name,
              category: activity.category,
              operating_status: activity.operatingStatus,
              summary: activity.summary,
              body: "",
              location_id: activity.locationId,
              cover_media_id: activity.cover?.id ?? "",
              slug: activity.slug,
              schedule_date: "",
              schedule_time: "",
            },
            body: activity.body,
            cover: activity.cover,
            display: activity.display,
            publishedLabel,
          }}
        />
      </div>
      <PageSections activity={activity} openId={isUuid(query.aberto) ? query.aberto : null} />
      <TeamsSection activity={activity} />
      <SchedulesSection activity={activity} locations={locations} />
      <StaffSection activity={activity} people={people} />
      {activity.canEdit ? (
        <section aria-labelledby="eliminar" className="mt-10 border-t border-ink/15 pt-6">
          <h2 id="eliminar" className="font-semibold">
            Eliminar atividade
          </h2>
          <p className="mt-1 text-sm text-muted">
            Uma atividade com resultados não se elimina: retire-a do site ou marque-a como Inativa.
          </p>
          <div className="mt-3">
            <ConfirmDelete
              title={activity.name}
              id={activity.id}
              action={deleteActivity}
              details={
                <p>
                  Também são apagados: {plural(counts.teams, "equipa", "equipas")},{" "}
                  {plural(counts.schedules, "horário", "horários")},{" "}
                  {plural(counts.staff, "responsável", "responsáveis")} e os separadores da página.
                </p>
              }
            />
          </div>
        </section>
      ) : null}
    </>
  );
}
