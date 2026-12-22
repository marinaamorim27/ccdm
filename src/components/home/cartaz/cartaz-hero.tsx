import Image from "next/image";
import type { HomeFeatured } from "@/components/home/types";
import { formatEventDate, formatNewsDate } from "@/lib/format/dates";

/**
 * Destaque em forma de cartaz de jogo: a fotografia ocupa a largura e a
 * data do evento é o elemento gráfico principal, num bloco vermelho.
 */
export function CartazHero({ featured }: { featured: HomeFeatured }) {
  const photo = featured.kind === "news" ? featured.item.photo : featured.photo;
  const title = featured.kind === "intro" ? featured.title : featured.item.title;

  return (
    <section aria-labelledby="destaque" className="relative bg-night text-on-night">
      {photo ? (
        // No computador a fotografia sangra até à margem direita, como num cartaz.
        <div className="relative aspect-[3/2] md:absolute md:inset-y-0 md:right-0 md:aspect-auto md:w-[62%]">
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(min-width: 768px) 62vw, 100vw"
            loading="eager"
            fetchPriority="high"
            className="object-cover object-[50%_30%]"
          />
        </div>
      ) : null}
      <div className="mx-auto max-w-6xl md:flex md:min-h-[40rem] md:items-end md:px-8">
        <div className="relative z-10 px-5 pb-12 md:w-[52%] md:bg-night md:px-0 md:pt-10 md:pr-10 md:pb-16">
          {featured.kind === "event" ? <PosterDate iso={featured.item.startsAt} /> : null}
          <h1
            id="destaque"
            className="mt-6 font-cartaz text-5xl leading-[0.92] font-black tracking-tight uppercase text-balance md:text-7xl"
          >
            {title}
          </h1>
          {featured.kind === "event" ? (
            <div className="mt-5 max-w-md space-y-1 text-lg text-on-night-muted">
              {featured.item.activityName ? (
                <p className="text-on-night">{featured.item.activityName}</p>
              ) : null}
              {featured.item.place ? <p>{featured.item.place}</p> : null}
              {featured.text ? <p className="pt-3">{featured.text}</p> : null}
            </div>
          ) : featured.kind === "news" ? (
            <p className="mt-5 max-w-md text-lg text-on-night-muted">
              {formatNewsDate(featured.item.publishedAt)}
              {featured.item.excerpt ? ` ${featured.item.excerpt}` : ""}
            </p>
          ) : (
            <p className="mt-5 max-w-md text-lg text-on-night-muted">{featured.text}</p>
          )}
        </div>
      </div>
    </section>
  );
}

/** Bloco de data como nos cartazes de jogo: dia grande, mês e hora. */
function PosterDate({ iso }: { iso: string }) {
  const date = formatEventDate(iso);
  return (
    <time
      dateTime={date.dateTime}
      className="-mt-10 inline-grid grid-cols-[auto_auto] items-end gap-x-4 bg-accent px-5 pt-3 pb-4 text-white md:mt-0"
    >
      <span className="col-span-2 pb-1 text-base font-semibold">{date.weekday}</span>
      <span className="font-cartaz text-[6.5rem] leading-[0.8] font-black md:text-[9rem]">
        {date.day}
      </span>
      <span className="pb-2 font-cartaz text-3xl leading-none font-bold uppercase md:text-4xl">
        {date.monthShort}
        {date.time ? (
          <span className="mt-1 block text-2xl font-bold md:text-3xl">{date.time}</span>
        ) : null}
      </span>
    </time>
  );
}
