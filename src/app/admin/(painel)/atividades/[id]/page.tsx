import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActivityForm } from "@/components/admin/activity-form";
import { SchedulesSection, StaffSection, TeamsSection } from "@/components/admin/activity-sections";
import {
  OwnSection,
  PageSections,
  PlayersSection,
  sectionPanelId,
} from "@/components/admin/page-sections";
import { hasOwnTab, isRepeatable, type SectionKind } from "@/lib/activities/sections";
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
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
        <Editor params={props.params} />
      </Suspense>
    </main>
  );
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

async function Editor({ params }: Pick<PageProps<"/admin/atividades/[id]">, "params">) {
  const session = await requireStaff("editor");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [activity, locations] = await Promise.all([
    getActivityAdmin(supabase, session, id),
    locationOptions(supabase),
  ]);
  if (!activity) notFound();
  // A lista de pessoas só é lida por quem pode escolher responsáveis.
  const people = activity.canEdit ? await personOptions(supabase) : [];

  const publishedLabel = activity.publishedAt
    ? `${formatNewsDate(activity.publishedAt)}, ${isoToLisbonInput(activity.publishedAt).time}`
    : null;
  const { counts } = activity;
  const has = (kind: SectionKind) => activity.sections.some((section) => section.kind === kind);

  return (
    <ActivityForm
      panels={[
        // Cada um destes separadores existe enquanto a página dele existir em "Página no site".
        ...(has("equipas")
          ? [
              {
                id: "equipa",
                title: "Equipa e jogadores",
                content: (
                  <div className="flex flex-col gap-10">
                    <TeamsSection activity={activity} />
                    <PlayersSection activity={activity} />
                  </div>
                ),
              },
            ]
          : []),
        ...(has("horarios")
          ? [
              {
                id: "horarios",
                title: `Horários (${counts.schedules})`,
                content: <SchedulesSection activity={activity} locations={locations} />,
              },
            ]
          : []),
        ...(has("responsaveis")
          ? [
              {
                id: "responsaveis",
                title: `Responsáveis (${counts.staff})`,
                content: <StaffSection activity={activity} people={people} />,
              },
            ]
          : []),
        // Só a Direção mexe nestas secções; o editor vê a lista em "Página no site".
        ...(activity.canEdit ? activity.sections : []).flatMap((section) =>
          hasOwnTab(section.kind)
            ? [
                {
                  id: sectionPanelId(section),
                  title: isRepeatable(section.kind)
                    ? `${section.title} (${section.items.length})`
                    : section.title,
                  content: (
                    <OwnSection section={section} kind={section.kind} activityId={activity.id} />
                  ),
                },
              ]
            : [],
        ),
        {
          id: "pagina",
          title: "Página no site",
          content: (
            <div className="flex flex-col gap-10">
              <PageSections activity={activity} />
              {/* Os resultados usam a equipa: sem o separador dela, os dados ficam aqui. */}
              {!has("equipas") && activity.teams.length > 0 ? (
                <TeamsSection activity={activity} />
              ) : null}
            </div>
          ),
        },
      ]}
      removeDetails={
        <p>
          Também são apagados: {plural(counts.teams, "equipa", "equipas")},{" "}
          {plural(counts.schedules, "horário", "horários")},{" "}
          {plural(counts.staff, "responsável", "responsáveis")} e os separadores da página.
        </p>
      }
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
  );
}
