import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { EmptyNote, PageHero, RichText, container } from "@/components/site/page-parts";
import { PreviewBanner } from "@/components/site/preview-banner";
import { getPagePreview, isPreview } from "@/lib/data/preview";
import { getPage } from "@/lib/data/public";
import { hasRichText } from "@/lib/richtext/render";
import { PENDING_TEXT } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Política de privacidade",
  description: "Como o CCDM trata os dados pessoais recebidos através do site.",
  path: "/privacidade",
});

export default async function PrivacyPage() {
  const preview = await isPreview();
  const page = preview ? await getPagePreview("privacidade") : await getPage("privacidade");
  return (
    <main id="conteudo" tabIndex={-1} className="flex-1">
      {preview ? <PreviewBanner path="/privacidade" /> : null}
      <PageHero title="Política de privacidade" size="medium" intro={page?.summary} />
      <div className={`${container} py-12 md:py-16`}>
        {page && hasRichText(page.body) ? (
          <RichText doc={page.body} />
        ) : (
          <EmptyNote>{PENDING_TEXT}</EmptyNote>
        )}
      </div>
    </main>
  );
}
