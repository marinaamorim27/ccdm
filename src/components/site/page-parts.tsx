import Image from "next/image";
import type { ReactNode } from "react";
import type { Photo } from "@/lib/data/types";
import { WholePhoto } from "@/components/site/whole-photo";
import { RichTextView, hasRichText } from "@/lib/richtext/render";

export const container = "mx-auto w-full max-w-6xl px-5 md:px-8";
export const displayTitle =
  "font-cartaz leading-[0.92] font-black tracking-tight uppercase text-balance";

/**
 * Faixa escura no topo de cada página: título grande, linha de contexto e,
 * se houver, uma fotografia que sangra até à margem direita (como na página
 * inicial). Com photoFit="whole", a fotografia aparece inteira e mais pequena,
 * dentro da coluna: é o caso das notícias e dos eventos, que usam cartazes.
 */
export function PageHero({
  title,
  kicker,
  intro,
  photo,
  photoFit = "bleed",
  size = "large",
  children,
}: {
  title: string;
  /** "medium" para títulos longos, como os das notícias. */
  size?: "large" | "medium";
  kicker?: ReactNode;
  intro?: string | null;
  photo?: Photo;
  photoFit?: "bleed" | "whole";
  children?: ReactNode;
}) {
  const whole = photoFit === "whole" ? photo : undefined;
  return (
    <header className="relative bg-night text-on-night">
      {photo && !whole ? (
        <div className="relative aspect-[3/2] md:absolute md:inset-y-0 md:right-0 md:aspect-auto md:w-[42%]">
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            unoptimized={photo.unoptimized}
            sizes="(min-width: 768px) 42vw, 100vw"
            loading="eager"
            fetchPriority="high"
            className="object-cover object-[50%_30%]"
          />
        </div>
      ) : null}
      <div
        className={`${container} ${photo ? "md:flex md:min-h-[22rem] md:items-end" : ""} ${whole ? "md:justify-between" : ""}`}
      >
        {whole ? (
          <div className="pt-8 md:order-last md:w-[40%] md:py-10">
            <WholePhoto
              photo={whole}
              sizes="(min-width: 768px) 28rem, 100vw"
              priority
              className="[--altura:18rem] md:ml-auto md:[--altura:22rem]"
            />
          </div>
        ) : null}
        <div
          className={`relative z-10 pt-10 pb-10 md:pt-14 md:pb-12 ${photo ? "md:w-[54%] md:pr-8" : ""}`}
        >
          {kicker ? <div className="text-xl font-bold text-accent-on-night">{kicker}</div> : null}
          <h1
            className={`mt-3 text-paper-deep ${size === "large" ? "text-5xl md:text-7xl" : "text-4xl md:text-6xl"} ${displayTitle}`}
          >
            {title}
          </h1>
          {intro ? <p className="mt-5 max-w-xl text-lg text-on-night-muted">{intro}</p> : null}
          {children}
        </div>
      </div>
    </header>
  );
}

/** Secção de conteúdo numa página clara, com o título a negrito e um filete. */
export function Section({
  id,
  title,
  children,
  className = "",
}: {
  id: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={className}>
      <h2 id={id} className="border-t-4 border-ink pt-4 font-cartaz text-3xl font-black uppercase">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** Texto do painel, ou nada quando ainda não foi escrito. */
export function RichText({ doc }: { doc: unknown }) {
  if (!hasRichText(doc)) return null;
  return (
    <div className="texto">
      <RichTextView doc={doc} />
    </div>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="text-lg text-muted">{children}</p>;
}

/** Linha "Fotografia: …" quando a imagem tem crédito. */
export function PhotoCredit({ photo }: { photo?: Photo }) {
  if (!photo?.credit) return null;
  return <p className="mt-2 text-sm text-muted">Fotografia: {photo.credit}</p>;
}
