import Image from "next/image";
import Link from "next/link";
import type { HomeFeatured } from "@/lib/data/types";
import { EventDateText } from "@/components/site/event-date";
import { WholePhoto } from "@/components/site/whole-photo";
import { formatNewsDate } from "@/lib/format/dates";

/**
 * Destaque em forma de cartaz de jogo: a fotografia sangra até à margem e a
 * data do evento abre o título, a vermelho. Nos eventos e nas notícias a imagem
 * pode ser um cartaz: aparece inteira, sem cortes. Sem fotografia, a faixa fica à
 * altura do texto, com o emblema no lugar da imagem (só no computador).
 */
export function CartazHero({ featured }: { featured: HomeFeatured }) {
  const photo = featured.kind === "intro" ? featured.photo : featured.item.photo;
  const whole = featured.kind === "intro" ? undefined : photo;
  const title = featured.kind === "intro" ? featured.title : featured.item.title;

  return (
    <section
      aria-labelledby="destaque"
      className={`relative bg-night text-on-night ${photo ? "" : "border-b-8 border-accent"}`}
    >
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
      <div
        className={`mx-auto max-w-6xl md:flex md:justify-between md:px-8 ${photo ? "md:min-h-[40rem] md:items-end" : "md:items-center md:py-6"}`}
      >
        {whole ? (
          <div className="px-5 pt-8 md:order-last md:w-1/2 md:px-0 md:py-16">
            <WholePhoto
              photo={whole}
              sizes="(min-width: 768px) 34rem, 100vw"
              priority
              className="[--altura:20rem] md:ml-auto md:[--altura:30rem]"
            />
          </div>
        ) : null}
        {photo ? null : (
          <Image
            src="/marca/ccdm-simbolo-negativo.webp"
            alt=""
            width={264}
            height={300}
            className="hidden h-[300px] w-[264px] shrink-0 md:order-last md:block"
          />
        )}
        <div
          className={`relative z-10 px-5 pt-8 pb-12 md:px-0 md:pr-8 ${photo ? "md:w-[46%] md:pt-10 md:pb-16" : "md:w-[64%] md:py-12"}`}
        >
          {featured.kind === "event" ? (
            // Texto grande e a negrito: o vermelho sobre preto cumpre o contraste para texto grande.
            <p className="text-xl font-bold text-accent">
              <EventDateText
                iso={featured.item.startsAt}
                allDay={featured.item.allDay}
                className="first-letter:uppercase inline-block"
              />
            </p>
          ) : null}
          <h1
            id="destaque"
            className="mt-4 font-cartaz text-5xl leading-[0.92] font-black tracking-tight uppercase text-balance md:text-7xl"
          >
            {featured.kind === "intro" ? (
              title
            ) : (
              <Link
                href={`/${featured.kind === "event" ? "agenda" : "noticias"}/${featured.item.slug}`}
                className="hover:text-accent"
              >
                {title}
              </Link>
            )}
          </h1>
          {featured.kind === "event" ? (
            <div className="mt-5 max-w-md space-y-1 text-lg text-on-night-muted">
              {featured.item.activityName ? (
                <p className="text-on-night">{featured.item.activityName}</p>
              ) : null}
              {featured.item.place ? <p>{featured.item.place}</p> : null}
              {featured.item.excerpt ? <p className="pt-3">{featured.item.excerpt}</p> : null}
            </div>
          ) : featured.kind === "news" ? (
            <p className="mt-5 max-w-md text-lg text-on-night-muted">
              {formatNewsDate(featured.item.publishedAt)}
              {featured.item.excerpt ? ` ${featured.item.excerpt}` : ""}
            </p>
          ) : featured.text ? (
            <p className="mt-5 max-w-md text-lg text-on-night-muted">{featured.text}</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
