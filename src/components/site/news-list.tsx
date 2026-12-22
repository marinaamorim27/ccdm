import Image from "next/image";
import Link from "next/link";
import type { NewsSummary } from "@/lib/data/types";
import { formatNewsDate } from "@/lib/format/dates";

/** Lista de notícias (fundo claro): data, título, resumo e miniatura. */
export function NewsList({
  news,
  headingLevel = 3,
  className = "",
}: {
  news: NewsSummary[];
  headingLevel?: 2 | 3;
  className?: string;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className={className}>
      {news.map((item) => (
        <li
          key={item.slug}
          className="grid grid-cols-[1fr_auto] gap-x-6 border-t-2 border-ink py-5 md:grid-cols-[1fr_10rem]"
        >
          <div>
            <p className="text-sm text-muted">
              <time dateTime={item.publishedAt}>{formatNewsDate(item.publishedAt)}</time>
              {item.activityName ? ` · ${item.activityName}` : ""}
            </p>
            <Heading className="mt-1 text-xl font-semibold text-balance md:text-2xl">
              <Link href={`/noticias/${item.slug}`} className="hover:text-accent-ink">
                {item.title}
              </Link>
            </Heading>
            {item.excerpt ? <p className="mt-2 max-w-prose text-muted">{item.excerpt}</p> : null}
          </div>
          {item.photo ? (
            <div className="relative aspect-[4/3] w-24 md:w-40">
              <Image
                src={item.photo.src}
                alt={item.photo.alt}
                fill
                sizes="160px"
                className="object-cover"
              />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
