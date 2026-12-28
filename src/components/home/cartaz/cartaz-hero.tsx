import Image from "next/image";
import Link from "next/link";
import type { HomeFeatured } from "@/lib/data/types";
import { EventDateText } from "@/components/site/event-date";
import { WholePhoto } from "@/components/site/whole-photo";
import { formatNewsDate } from "@/lib/format/dates";
import { SITE_NAME } from "@/lib/site";

/**
 * Abertura em forma de cartaz de jogo. O título é sempre o nome do clube; o
 * próximo evento (ou a última notícia) vem por baixo, em segundo plano. Nos eventos e nas notícias a imagem
 * pode ser um cartaz: aparece inteira, sem cortes.
 */
export function CartazHero({ featured }: { featured: HomeFeatured }) {
  const photo = featured.kind === "intro" ? featured.photo : featured.item.photo;
  const whole = featured.kind === "intro" ? undefined : photo;

  return (
    <section aria-labelledby="destaque" className="relative bg-night text-on-night">
      {photo && !whole ? (
        // No computador a fotografia sangra até à margem direita, como num cartaz.
        <div className="relative aspect-[3/2] md:absolute md:inset-y-0 md:right-0 md:aspect-auto md:w-1/2">
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            loading="eager"
            fetchPriority="high"
            className="object-cover object-[50%_30%]"
          />
        </div>
      ) : null}
      <div className="mx-auto max-w-6xl md:flex md:min-h-[40rem] md:items-end md:justify-between md:px-8">
        <div className="relative z-10 px-5 pt-8 pb-8 md:w-[46%] md:px-0 md:pt-10 md:pr-8 md:pb-16">
          <h1
            id="destaque"
            className="font-cartaz text-5xl leading-[0.92] font-black tracking-tight uppercase text-balance md:text-7xl"
          >
            {SITE_NAME}
          </h1>
          {featured.kind === "intro" ? (
            featured.text ? (
              <p className="mt-5 max-w-md text-lg text-on-night-muted">{featured.text}</p>
            ) : null
          ) : (
            <div className="mt-8 max-w-md border-t-2 border-accent pt-4 text-lg text-on-night-muted">
              <p>{featured.kind === "event" ? "Próximo evento" : "Última notícia"}</p>
              <p className="mt-1 text-2xl leading-tight font-semibold text-balance text-on-night">
                <Link
                  href={`/${featured.kind === "event" ? "agenda" : "noticias"}/${featured.item.slug}`}
                  className="hover:underline hover:underline-offset-4"
                >
                  {featured.item.title}
                </Link>
              </p>
              {featured.kind === "event" ? (
                <>
                  <p className="mt-2 text-on-night">
                    <EventDateText
                      iso={featured.item.startsAt}
                      allDay={featured.item.allDay}
                      className="inline-block first-letter:uppercase"
                    />
                  </p>
                  {featured.item.activityName ? <p>{featured.item.activityName}</p> : null}
                  {featured.item.place ? <p>{featured.item.place}</p> : null}
                </>
              ) : (
                <p className="mt-2 text-on-night">{formatNewsDate(featured.item.publishedAt)}</p>
              )}
              {featured.item.excerpt ? <p className="mt-2">{featured.item.excerpt}</p> : null}
            </div>
          )}
        </div>
        {whole ? (
          <div className="px-5 pb-12 md:w-1/2 md:px-0 md:py-16">
            <WholePhoto
              photo={whole}
              sizes="(min-width: 768px) 34rem, 100vw"
              priority
              className="[--altura:20rem] md:ml-auto md:[--altura:30rem]"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
