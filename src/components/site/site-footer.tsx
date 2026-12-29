import Link from "next/link";
import type { ReactNode } from "react";
import { Snow } from "@/components/site/snow";
import type { ContactItem } from "@/lib/data/types";
import { NAV_ITEMS, SITE_NAME, SITE_SHORT_NAME } from "@/lib/site";

const linkClass = "hover:text-on-night hover:underline underline-offset-4";

/** Título visual de cada grupo; não é um heading, para não se misturar com os da página. */
function GroupTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mb-4 font-semibold text-paper-deep">
      {children}
    </p>
  );
}

function ContactGroup({
  id,
  title,
  items,
  show,
}: {
  id: string;
  title: string;
  items: ContactItem[];
  show: "label" | "value";
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <GroupTitle id={id}>{title}</GroupTitle>
      <ul aria-labelledby={id} className="space-y-2.5 text-sm">
        {items.map((contact) => (
          <li key={`${contact.kind}:${contact.label}:${contact.value}`} className="break-words">
            {contact.href ? (
              <a href={contact.href} className={linkClass}>
                {contact[show]}
              </a>
            ) : (
              contact.value
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Rodapé: identificação do clube, navegação, contactos e redes sociais em grupos com título. */
export function SiteFooter({ contacts }: { contacts: ContactItem[] }) {
  const social = contacts.filter((contact) => contact.kind === "social");
  const direct = contacts.filter((contact) => contact.kind !== "social");

  return (
    <footer className="border-t border-on-night-muted/30 bg-night text-on-night-muted">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.5fr_1.2fr_1.3fr_0.7fr]">
          <p className="leading-tight">
            <span className="block text-2xl font-bold tracking-tight text-paper-deep">
              {SITE_SHORT_NAME}
            </span>
            <span className="block max-w-48 text-sm text-balance">{SITE_NAME}</span>
          </p>
          <nav aria-label="Rodapé">
            <GroupTitle id="rodape-navegacao">Navegação</GroupTitle>
            <ul
              aria-labelledby="rodape-navegacao"
              className="grid max-w-64 grid-flow-col grid-rows-4 gap-x-8 gap-y-2.5 text-sm"
            >
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <ContactGroup id="rodape-contactos" title="Contactos" items={direct} show="value" />
          <ContactGroup id="rodape-redes" title="Redes sociais" items={social} show="label" />
        </div>
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-3 border-t border-on-night-muted/30 py-5 text-sm">
          <Link href="/privacidade" className={linkClass}>
            Privacidade
          </Link>
          <Snow />
        </div>
      </div>
    </footer>
  );
}
