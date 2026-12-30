import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { ActivityList } from "@/components/site/activity-list";
import { EmptyNote, PageHero, container } from "@/components/site/page-parts";
import { listActivities } from "@/lib/data/public";

export const metadata: Metadata = pageMetadata({
  title: "Atividades",
  description: "Modalidades desportivas e atividades culturais do CCDM.",
  path: "/atividades",
});

export default async function ActivitiesPage() {
  const activities = await listActivities();
  return (
    <main id="conteudo" tabIndex={-1} className="flex-1">
      <PageHero title="Atividades" />
      <div className={`${container} py-12 md:py-16`}>
        {activities.length === 0 ? (
          <EmptyNote>Sem atividades publicadas.</EmptyNote>
        ) : (
          <ActivityList activities={activities} tone="paper" headingLevel={2} />
        )}
      </div>
    </main>
  );
}
