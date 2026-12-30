import Image from "next/image";
import Link from "next/link";
import { ActivityStatus } from "@/components/site/activity-status";
import type { ActivitySummary } from "@/lib/data/types";
import { CATEGORY_LABEL } from "@/lib/site";

/** Lista de atividades com categoria, estado de funcionamento e fotografia. */
export function ActivityList({
  activities,
  tone,
  headingLevel = 3,
  className = "",
}: {
  activities: ActivitySummary[];
  tone: "night" | "paper";
  headingLevel?: 2 | 3;
  className?: string;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const night = tone === "night";
  const rule = night ? "border-on-night-muted/40" : "border-ink";
  const muted = night ? "text-on-night-muted" : "text-muted";
  const title = night ? "text-paper-deep" : "";
  const hover = night ? "hover:text-accent-on-night" : "hover:text-accent-ink";
  return (
    <ul className={`border-b ${rule} ${className}`}>
      {activities.map((activity) => (
        <li
          key={activity.slug}
          className={`grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-t ${rule} py-5 md:grid-cols-[minmax(0,1fr)_14rem_6rem]`}
        >
          <div>
            <Heading
              className={`font-cartaz text-3xl leading-tight font-bold uppercase md:text-4xl ${title}`}
            >
              <Link href={`/atividades/${activity.slug}`} className={hover}>
                {activity.name}
              </Link>
            </Heading>
            {activity.summary ? (
              <p className={`mt-1 max-w-prose ${muted}`}>{activity.summary}</p>
            ) : null}
          </div>
          <div className="col-start-1 flex flex-wrap items-center gap-x-4 gap-y-1 md:col-start-2 md:row-start-1 md:flex-col md:items-start">
            <span className={`text-sm ${muted}`}>{CATEGORY_LABEL[activity.category]}</span>
            <ActivityStatus status={activity.operatingStatus} tone={tone} />
          </div>
          {activity.photo ? (
            <div className="relative col-start-2 row-span-2 row-start-1 size-20 md:col-start-3 md:size-24">
              <Image
                src={activity.photo.src}
                alt={activity.photo.alt}
                fill
                sizes="96px"
                className="object-cover grayscale"
              />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
