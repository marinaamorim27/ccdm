import Image from "next/image";
import Link from "next/link";
import { ActivitiesMenu } from "@/components/site/activities-menu";
import { MobileMenu } from "@/components/site/mobile-menu";
import { NAV_ITEMS, SITE_NAME, SITE_SHORT_NAME } from "@/lib/site";

const navLink = "text-on-night underline-offset-8 hover:text-accent-on-night hover:underline";

/**
 * Cabeçalho do site, sempre escuro: emblema na versão invertida (figura
 * clara, para se ver no fundo escuro), sigla, nome completo e navegação.
 * Fica fixo no topo ao percorrer a página (ver scroll-padding em globals.css).
 */
export function SiteHeader({ activities }: { activities: { href: string; label: string }[] }) {
  return (
    <header data-cabecalho-fixo className="sticky top-0 z-40 bg-night text-on-night">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-4 md:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <Image
            src="/marca/ccdm-simbolo-negativo.webp"
            alt=""
            width={44}
            height={50}
            className="h-[50px] w-11 shrink-0"
            loading="eager"
          />
          <span className="min-w-0 leading-tight">
            <span className="block text-2xl font-bold tracking-tight text-paper-deep">
              {SITE_SHORT_NAME}
            </span>
            <span className="block text-sm text-on-night-muted">{SITE_NAME}</span>
          </span>
        </Link>
        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex gap-6 text-[0.95rem] font-medium">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                {item.href === "/atividades" && activities.length > 0 ? (
                  <ActivitiesMenu item={item} activities={activities} linkClassName={navLink} />
                ) : (
                  <Link href={item.href} className={navLink}>
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <MobileMenu
          items={NAV_ITEMS.map((item) =>
            item.href === "/atividades" ? { ...item, children: activities } : item,
          )}
          buttonClassName="shrink-0 border-2 border-on-night px-3 py-1.5 text-sm font-semibold"
          panelClassName="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-7rem)] overflow-y-auto border-t-4 border-accent bg-night px-5 pb-6"
          linkClassName="block border-b border-on-night-muted/40 py-3 text-lg font-medium text-on-night"
        />
      </div>
    </header>
  );
}
