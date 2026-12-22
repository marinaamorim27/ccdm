import Image from "next/image";
import Link from "next/link";
import { ActivityList } from "@/components/site/activity-list";
import { EventList } from "@/components/site/event-list";
import type { HomeContent } from "@/lib/data/types";
import { MEMBERSHIP, PENDING_TEXT } from "@/lib/site";
import { formatNewsDate } from "@/lib/format/dates";

const container = "mx-auto max-w-6xl px-5 md:px-8";
const sectionTitle =
  "font-cartaz text-5xl leading-none font-black tracking-tight uppercase md:text-7xl";

export function CartazActivities({ activities }: Pick<HomeContent, "activities">) {
  return (
    <section aria-labelledby="atividades" className="bg-night py-16 text-on-night md:py-24">
      <div className={container}>
        <h2 id="atividades" className={sectionTitle}>
          Atividades
        </h2>
        {activities.length === 0 ? (
          <p className="mt-8 text-lg text-on-night-muted">Sem atividades publicadas.</p>
        ) : (
          <ActivityList activities={activities} tone="night" className="mt-10" />
        )}
      </div>
    </section>
  );
}

export function CartazAgenda({ events }: Pick<HomeContent, "events">) {
  return (
    <section aria-labelledby="agenda" className="bg-on-night py-16 text-ink md:py-24">
      <div className={container}>
        <h2 id="agenda" className={sectionTitle}>
          Agenda
        </h2>
        {events.length === 0 ? (
          <p className="mt-8 text-lg text-muted">Sem eventos agendados.</p>
        ) : (
          <EventList events={events} className="mt-10" />
        )}
      </div>
    </section>
  );
}

export function CartazNews({ news }: Pick<HomeContent, "news">) {
  const [lead, ...rest] = news;
  return (
    <section aria-labelledby="noticias" className="bg-on-night pb-16 text-ink md:pb-24">
      <div className={container}>
        <h2 id="noticias" className={`border-t-8 border-ink pt-10 ${sectionTitle}`}>
          Notícias
        </h2>
        {!lead ? (
          <p className="mt-8 text-lg text-muted">Sem notícias publicadas.</p>
        ) : (
          <div className="mt-10 grid gap-10 md:grid-cols-12">
            <article className="md:col-span-7">
              {lead.photo ? (
                <div className="relative aspect-[4/3]">
                  <Image
                    src={lead.photo.src}
                    alt={lead.photo.alt}
                    fill
                    sizes="(min-width: 768px) 58vw, 100vw"
                    className="object-cover"
                  />
                </div>
              ) : null}
              <p className="mt-5 text-sm text-muted">{formatNewsDate(lead.publishedAt)}</p>
              <h3 className="mt-2 text-3xl leading-tight font-semibold text-balance">
                <Link href={`/noticias/${lead.slug}`} className="hover:text-accent-ink">
                  {lead.title}
                </Link>
              </h3>
              {lead.excerpt ? <p className="mt-3 max-w-prose text-muted">{lead.excerpt}</p> : null}
            </article>
            <ul className="md:col-span-5">
              {rest.map((item) => (
                <li key={item.slug} className="border-t-2 border-ink py-5 first:pt-5">
                  <p className="text-sm text-muted">{formatNewsDate(item.publishedAt)}</p>
                  <h3 className="mt-1 text-xl font-semibold text-balance">
                    <Link href={`/noticias/${item.slug}`} className="hover:text-accent-ink">
                      {item.title}
                    </Link>
                  </h3>
                  {item.excerpt ? <p className="mt-2 text-muted">{item.excerpt}</p> : null}
                </li>
              ))}
              <li className="border-t-2 border-ink pt-5">
                <Link href="/noticias" className="font-semibold underline underline-offset-4">
                  Ver todas as notícias
                </Link>
              </li>
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

export function CartazMembership() {
  const membership = MEMBERSHIP;
  return (
    <section
      aria-labelledby="socio"
      className="relative overflow-hidden bg-accent py-16 text-white md:py-24"
    >
      {/* As duas diagonais do X do emblema, só como grafismo. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-1/2">
        <span className="absolute top-1/2 right-[-10%] h-6 w-[140%] -translate-y-1/2 rotate-[38deg] bg-ink/25" />
        <span className="absolute top-1/2 right-[-10%] h-6 w-[140%] -translate-y-1/2 -rotate-[38deg] bg-ink/25" />
      </div>
      <div className={`relative ${container}`}>
        <h2 id="socio" className={sectionTitle}>
          {membership.title}
        </h2>
        <p className="mt-6 max-w-xl text-xl">{membership.text}</p>
        <Link
          href={membership.href}
          className="mt-8 inline-block border-2 border-white px-6 py-3 text-lg font-semibold hover:bg-white hover:text-accent-ink"
        >
          {membership.action}
        </Link>
      </div>
    </section>
  );
}

export function CartazContacts({ contacts }: Pick<HomeContent, "contacts">) {
  return (
    <section aria-labelledby="contactos" className="bg-night py-16 text-on-night md:py-24">
      <div className={container}>
        <h2 id="contactos" className={sectionTitle}>
          Contactos
        </h2>
        {contacts.length === 0 ? (
          <p className="mt-8 text-lg text-on-night-muted">{PENDING_TEXT}</p>
        ) : (
          <dl className="mt-10 grid gap-8 md:grid-cols-3">
            {contacts.map((contact) => (
              <div
                key={`${contact.kind}:${contact.label}:${contact.value}`}
                className="border-t border-on-night-muted/40 pt-4"
              >
                <dt className="text-sm text-on-night-muted">{contact.label}</dt>
                <dd className="mt-1 text-xl">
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
        )}
        <p className="mt-10">
          <Link
            href="/contactos"
            className="font-semibold underline underline-offset-4 hover:text-accent"
          >
            Enviar uma mensagem
          </Link>
        </p>
      </div>
    </section>
  );
}
