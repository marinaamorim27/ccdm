import Link from "next/link";
import { NAV_ITEMS, SITE_NAME, type HomeContent } from "@/components/home/types";

type Props = { tone: "night" | "paper"; contacts: HomeContent["contacts"] };

export function SiteFooter({ tone, contacts }: Props) {
  const night = tone === "night";
  return (
    <footer className={night ? "bg-night text-on-night-muted" : "bg-ink text-on-night-muted"}>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[2fr_1fr_1fr] md:px-8">
        <p className="max-w-xs text-on-night">{SITE_NAME}</p>
        <nav aria-label="Rodapé">
          <ul className="space-y-2 text-sm">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-on-night hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/privacidade" className="hover:text-on-night hover:underline">
                Privacidade
              </Link>
            </li>
          </ul>
        </nav>
        <ul className="space-y-2 text-sm">
          {contacts.map((contact) => (
            <li key={contact.label}>
              {contact.href ? (
                <a href={contact.href} className="hover:text-on-night hover:underline">
                  {contact.value}
                </a>
              ) : (
                contact.value
              )}
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
