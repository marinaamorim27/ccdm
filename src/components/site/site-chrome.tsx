import type { ReactNode } from "react";
import { listActivities, listContacts } from "@/lib/data/public";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Snow } from "@/components/site/snow";

/** Cabeçalho, ligação para saltar a navegação e rodapé de todas as páginas públicas. */
export async function SiteChrome({ children }: { children: ReactNode }) {
  const [contacts, activities] = await Promise.all([listContacts(), listActivities()]);
  return (
    <div className="flex min-h-full flex-1 flex-col bg-night">
      <a
        href="#conteudo"
        className="sr-only z-50 bg-accent px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Saltar para o conteúdo
      </a>
      <SiteHeader
        activities={activities.map(({ slug, name }) => ({
          href: `/atividades/${slug}`,
          label: name,
        }))}
      />
      <div className="flex flex-1 flex-col bg-on-night text-ink">{children}</div>
      <SiteFooter contacts={contacts} />
      <Snow />
    </div>
  );
}
