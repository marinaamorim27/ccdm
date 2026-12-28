import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import {
  EmptyNote,
  PageHero,
  PhotoCaption,
  RichText,
  Section,
  container,
} from "@/components/site/page-parts";
import { PreviewBanner } from "@/components/site/preview-banner";
import { getPagePreview, isPreview } from "@/lib/data/preview";
import { getPage, listBoard } from "@/lib/data/public";
import type { PageDetail } from "@/lib/data/types";
import { hasRichText } from "@/lib/richtext/render";
import { PENDING_TEXT, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Sobre",
  description: `História, missão, instalações e direção do ${SITE_NAME}.`,
  path: "/sobre",
});

/** Texto de uma página institucional, ou o aviso de que está em preparação. */
function PageText({ page }: { page: PageDetail | null }) {
  if (!page || (!hasRichText(page.body) && !page.summary)) {
    return <EmptyNote>{PENDING_TEXT}</EmptyNote>;
  }
  return (
    <>
      {page.summary ? <p className="mb-5 max-w-prose text-xl">{page.summary}</p> : null}
      <RichText doc={page.body} />
      <PhotoCaption photo={page.photo} />
    </>
  );
}

export default async function AboutPage() {
  const preview = await isPreview();
  const read = preview ? getPagePreview : getPage;
  const [historia, missao, instalacoes, board] = await Promise.all([
    read("historia"),
    read("missao"),
    read("instalacoes"),
    listBoard(),
  ]);
  return (
    <main id="conteudo" tabIndex={-1} className="flex-1">
      {preview ? <PreviewBanner path="/sobre" /> : null}
      <PageHero title="Sobre o CCDM" intro={SITE_NAME} />
      <div className={`${container} space-y-16 py-12 md:py-16`}>
        <Section id="historia" title="História">
          <PageText page={historia} />
        </Section>
        <div className="grid gap-16 md:grid-cols-2">
          <Section id="missao" title="Missão">
            <PageText page={missao} />
          </Section>
          <Section id="instalacoes" title="Instalações">
            <PageText page={instalacoes} />
          </Section>
        </div>
        <Section id="direcao" title="Direção">
          {board.length === 0 ? (
            <EmptyNote>{PENDING_TEXT}</EmptyNote>
          ) : (
            <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
              {board.map((member) => (
                <li key={`${member.position}:${member.name}`}>
                  <p className="text-sm text-muted">{member.position}</p>
                  <p className="text-xl font-semibold">{member.name}</p>
                  <p className="text-sm text-muted">{member.termLabel}</p>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </main>
  );
}
