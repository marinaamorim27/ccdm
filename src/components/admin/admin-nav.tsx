"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { groupNav, type AdminNavItem } from "@/lib/admin/nav";

function isCurrent(pathname: string, href: string) {
  return href === "/admin"
    ? pathname === "/admin"
    : pathname === href || pathname.startsWith(`${href}/`);
}

function Links({
  items,
  pathname,
  onNavigate,
}: {
  items: AdminNavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-4">
      {groupNav(items).map(({ group, items }, index) => (
        <div key={group ?? "topo"}>
          {group ? (
            <p
              id={`${id}-${index}`}
              className="px-5 pb-1 text-xs font-semibold tracking-wide text-muted uppercase"
            >
              {group}
            </p>
          ) : null}
          <ul aria-labelledby={group ? `${id}-${index}` : undefined} className="flex flex-col">
            {items.map((item) => {
              const current = isCurrent(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={current ? "page" : undefined}
                    onClick={onNavigate}
                    className={`flex min-h-11 items-center border-l-4 px-4 text-base lg:min-h-9 ${
                      current
                        ? "border-accent bg-paper font-semibold text-ink"
                        : "border-transparent text-ink hover:bg-paper"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Menu do painel: lateral no computador, num botão no telemóvel. */
export function AdminNav({ items }: { items: AdminNavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <nav aria-label="Painel" className="hidden lg:block">
        <Links items={items} pathname={pathname} />
      </nav>
      <div className="lg:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="menu-painel"
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-11 w-full items-center justify-between border-b border-ink/15 px-4 text-base font-semibold"
        >
          Menu
          <span aria-hidden="true">{open ? "−" : "+"}</span>
        </button>
        {open ? (
          <nav id="menu-painel" aria-label="Painel" className="border-b border-ink/15 py-2">
            <Links items={items} pathname={pathname} onNavigate={() => setOpen(false)} />
          </nav>
        ) : null}
      </div>
    </>
  );
}
