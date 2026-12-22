import Image from "next/image";
import Link from "next/link";
import { ActivityStatus } from "@/components/site/activity-status";
import { EventDateText } from "@/components/site/event-date";
import { CATEGORY_LABEL, type HomeContent, type HomeFeatured } from "@/components/home/types";
import { formatEventDate, formatNewsDate } from "@/lib/format/dates";

const container = "mx-auto max-w-6xl px-5 md:px-8";
const sectionTitle = "font-jornal text-4xl leading-tight font-bold md:text-5xl";
/** Filete duplo (preto largo e vermelho fino): as cores do emblema e do equipamento. */
function DoubleRule() {
  return (
    <div aria-hidden="true" className="border-t-4 border-ink">
      <div className="mt-[3px] border-t-2 border-accent" />
    </div>
  );
}

export function JornalHero({ featured }: { featured: HomeFeatured }) {
  const photo = featured.kind === "news" ? featured.item.photo : featured.photo;
  const title = featured.kind === "intro" ? featured.title : featured.item.title;
  return (
    <section aria-labelledby="destaque" className={container}>
      <DoubleRule />
      <div className="grid gap-8 pt-8 pb-14 md:grid-cols-12 md:gap-10 md:pt-12">
        <div className="md:col-span-7 md:py-4">
          {featured.kind === "event" ? (
            <p className="text-lg text-accent-ink">
              <EventDateText iso={featured.item.startsAt} className="first-letter:uppercase" />
            </p>
          ) : null}
          <h1
            id="destaque"
            className="mt-3 font-jornal text-5xl leading-[1.02] font-extrabold text-balance md:text-7xl"
          >
            {title}
          </h1>
          <div className="mt-6 max-w-xl space-y-2 text-xl leading-relaxed text-muted">
            {featured.kind === "event" ? (
              <>
                <p className="text-ink">
                  {[featured.item.activityName, featured.item.place].filter(Boolean).join(", ")}
                </p>
                {featured.text ? <p>{featured.text}</p> : null}
              </>
            ) : featured.kind === "news" ? (
              <p>
                {formatNewsDate(featured.item.publishedAt)}
                {featured.item.excerpt ? `. ${featured.item.excerpt}` : ""}
              </p>
            ) : (
              <p>{featured.text}</p>
            )}
          </div>
        </div>
        {photo ? (
          <figure className="md:col-span-5">
            <div className="relative aspect-[4/5] border border-ink">
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 768px) 40vw, 100vw"
                loading="eager"
                fetchPriority="high"
                className="object-cover"
              />
            </div>
            {featured.kind === "event" && featured.item.activityName ? (
              <figcaption className="mt-2 font-jornal text-sm text-muted italic">
                {featured.item.activityName}
              </figcaption>
            ) : null}
          </figure>
        ) : null}
      </div>
    </section>
  );
}

export function JornalActivities({ activities }: Pick<HomeContent, "activities">) {
  return (
    <section aria-labelledby="atividades" className={`${container} pb-16`}>
      <DoubleRule />
      <h2 id="atividades" className={`pt-5 ${sectionTitle}`}>
        Atividades
      </h2>
      <ul className="mt-8 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {activities.map((activity) => (
          <li key={activity.slug} className="border-t border-rule pt-4">
            {activity.photo ? (
              <div className="relative mb-4 aspect-[4/3]">
                <Image
                  src={activity.photo.srcSmall ?? activity.photo.src}
                  alt={activity.photo.alt}
                  fill
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
                  className="object-cover"
                />
              </div>
            ) : null}
            <h3 className="font-jornal text-2xl font-bold">
              <Link href={`/atividades/${activity.slug}`} className="hover:text-accent-ink">
                {activity.name}
              </Link>
            </h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="text-sm text-muted">{CATEGORY_LABEL[activity.category]}</span>
              <ActivityStatus status={activity.operatingStatus} tone="paper" />
            </p>
            <p className="mt-3 leading-relaxed text-muted">{activity.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function JornalAgenda({ events }: Pick<HomeContent, "events">) {
  return (
    <section aria-labelledby="agenda" className="bg-paper-deep py-16">
      <div className={container}>
        <h2 id="agenda" className={sectionTitle}>
          Agenda
        </h2>
        {events.length === 0 ? (
          <p className="mt-6 text-lg text-muted">Sem eventos agendados.</p>
        ) : (
          <ol className="mt-8 divide-y divide-rule border-y border-ink">
            {events.map((event) => {
              const date = formatEventDate(event.startsAt);
              return (
                <li
                  key={event.slug}
                  className="grid grid-cols-[5rem_1fr] gap-x-6 py-5 md:grid-cols-[7rem_1fr]"
                >
                  <time dateTime={date.dateTime} className="font-jornal leading-none">
                    <span className="block text-5xl font-bold">{date.day}</span>
                    <span className="mt-1 block text-lg">{date.month}</span>
                  </time>
                  <div>
                    <h3 className="font-jornal text-2xl font-bold text-balance">
                      <Link href={`/agenda/${event.slug}`} className="hover:text-accent-ink">
                        {event.title}
                      </Link>
                    </h3>
                    <p className="mt-2 text-muted">
                      <span className="first-letter:uppercase inline-block">{date.weekday}</span>
                      {date.time ? `, ${date.time}` : ""}
                      {event.place ? `. ${event.place}` : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

export function JornalNews({ news }: Pick<HomeContent, "news">) {
  const [lead, ...rest] = news;
  return (
    <section aria-labelledby="noticias" className={`${container} py-16`}>
      <DoubleRule />
      <h2 id="noticias" className={`pt-5 ${sectionTitle}`}>
        Notícias
      </h2>
      {!lead ? (
        <p className="mt-6 text-lg text-muted">Sem notícias publicadas.</p>
      ) : (
        <div className="mt-8 grid gap-10 md:grid-cols-12">
          <article className="grid gap-6 md:col-span-8 md:grid-cols-2 md:border-r md:border-rule md:pr-10">
            {lead.photo ? (
              <div className="relative aspect-[3/4]">
                <Image
                  src={lead.photo.srcSmall ?? lead.photo.src}
                  alt={lead.photo.alt}
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover"
                />
              </div>
            ) : null}
            <div>
              <p className="text-sm text-muted">{formatNewsDate(lead.publishedAt)}</p>
              <h3 className="mt-2 font-jornal text-3xl leading-tight font-bold text-balance">
                <Link href={`/noticias/${lead.slug}`} className="hover:text-accent-ink">
                  {lead.title}
                </Link>
              </h3>
              {lead.excerpt ? (
                <p className="mt-4 font-jornal text-lg leading-relaxed">{lead.excerpt}</p>
              ) : null}
            </div>
          </article>
          <ul className="divide-y divide-rule md:col-span-4">
            {rest.map((item) => (
              <li key={item.slug} className="py-5 first:pt-0">
                <p className="text-sm text-muted">{formatNewsDate(item.publishedAt)}</p>
                <h3 className="mt-1 font-jornal text-xl font-bold text-balance">
                  <Link href={`/noticias/${item.slug}`} className="hover:text-accent-ink">
                    {item.title}
                  </Link>
                </h3>
                {item.excerpt ? <p className="mt-2 text-muted">{item.excerpt}</p> : null}
              </li>
            ))}
            <li className="py-5">
              <Link
                href="/noticias"
                className="font-semibold text-accent-ink underline underline-offset-4"
              >
                Ver todas as notícias
              </Link>
            </li>
          </ul>
        </div>
      )}
    </section>
  );
}

export function JornalMembership({ membership }: Pick<HomeContent, "membership">) {
  return (
    <section aria-labelledby="socio" className={`${container} pb-16`}>
      <div className="grid gap-6 border-4 border-ink bg-white/40 p-8 md:grid-cols-[1fr_auto] md:items-end md:p-12">
        <div>
          <h2 id="socio" className={sectionTitle}>
            {membership.title}
          </h2>
          <p className="mt-4 max-w-xl font-jornal text-xl leading-relaxed">{membership.text}</p>
        </div>
        <Link
          href={membership.href}
          className="inline-block justify-self-start bg-accent px-6 py-3 text-lg font-bold text-white hover:bg-accent-ink"
        >
          {membership.action}
        </Link>
      </div>
    </section>
  );
}

export function JornalContacts({ contacts }: Pick<HomeContent, "contacts">) {
  return (
    <section aria-labelledby="contactos" className={`${container} pb-20`}>
      <DoubleRule />
      <h2 id="contactos" className={`pt-5 ${sectionTitle}`}>
        Contactos
      </h2>
      <dl className="mt-8 grid gap-8 md:grid-cols-3">
        {contacts.map((contact) => (
          <div key={contact.label}>
            <dt className="text-sm text-muted">{contact.label}</dt>
            <dd className="mt-1 font-jornal text-xl">
              {contact.href ? (
                <a href={contact.href} className="underline-offset-4 hover:underline">
                  {contact.value}
                </a>
              ) : (
                contact.value
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
