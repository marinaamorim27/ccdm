import Image from "next/image";
import Link from "next/link";
import { NAV_ITEMS, SITE_NAME } from "@/components/home/types";
import { MobileMenu } from "@/components/site/mobile-menu";

type Props = { tone: "night" | "paper"; homeHref?: string };

/** Cabeçalho do site: emblema, nome e navegação (menu próprio no telemóvel). */
export function SiteHeader({ tone, homeHref = "/" }: Props) {
  const night = tone === "night";
  const link = night
    ? "text-on-night hover:text-accent underline-offset-8 hover:underline"
    : "text-ink hover:text-accent-ink underline-offset-8 hover:underline";
  return (
    <header className={night ? "bg-night text-on-night" : "bg-paper text-ink"}>
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-4 md:px-8">
        {night ? (
          // No fundo escuro o emblema (preto) não se veria: o topo mostra o nome
          // em letras e o emblema original aparece nas secções claras da página.
          <Link href={homeHref} className="flex items-center gap-3" aria-label={SITE_NAME}>
            <span
              aria-hidden="true"
              className="font-cartaz text-4xl leading-none font-black text-accent"
            >
              CCDM
            </span>
            <span
              aria-hidden="true"
              className="hidden max-w-[13rem] text-xs leading-tight font-medium text-on-night-muted sm:block"
            >
              {SITE_NAME}
            </span>
          </Link>
        ) : (
          <Link href={homeHref} className="flex items-center gap-3">
            <Image
              src="/marca/ccdm-simbolo-transparente.webp"
              alt=""
              width={40}
              height={46}
              className="h-[46px] w-10"
              loading="eager"
            />
            <span className="max-w-[14rem] text-sm leading-tight font-semibold">{SITE_NAME}</span>
          </Link>
        )}
        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex gap-6 text-[0.95rem] font-medium">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={link}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <MobileMenu
          items={NAV_ITEMS}
          buttonClassName={`border-2 px-3 py-1.5 text-sm font-semibold ${night ? "border-on-night" : "border-ink"}`}
          panelClassName={`absolute inset-x-0 top-full z-40 border-t-4 border-accent px-5 pb-6 ${night ? "bg-night" : "bg-paper"}`}
          linkClassName={`block border-b py-3 text-lg font-medium ${night ? "border-on-night-muted/40 text-on-night" : "border-rule text-ink"}`}
        />
      </div>
    </header>
  );
}
