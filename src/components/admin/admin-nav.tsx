"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { groupNav, type ActivityLink, type AdminNavItem } from "@/lib/admin/nav";

function isCurrent(pathname: string, href: string) {
  return href === "/admin"
    ? pathname === "/admin"
    : pathname === href || pathname.startsWith(`${href}/`);
}

const ACTIVITIES = "/admin/atividades";

/** "Atividades", com a lista das que existem por baixo. */
function ActivitiesItem({
  item,
  activities,
  pathname,
  onNavigate,
}: {
  item: AdminNavItem;
  activities: ActivityLink[];
  pathname: string;
  onNavigate?: () => void;
}) {
  const listId = useId();
  const inside = isCurrent(pathname, ACTIVITIES);
  // Aberta em qualquer página das atividades, até alguém escolher o contrário.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = chosen ?? inside;
  const openActivity = activities.find(({ id }) => pathname === `${ACTIVITIES}/${id}`);
  return (
    <li>
      <div
        className={`flex border-l-4 ${
          inside ? "border-accent bg-paper font-semibold" : "border-transparent hover:bg-paper"
        }`}
      >
        <Link
          href={item.href}
          aria-current={inside && !(open && openActivity) ? "page" : undefined}
          onClick={onNavigate}
          className="flex min-h-11 flex-1 items-center px-4 text-base lg:min-h-9"
        >
          {item.label}
        </Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          aria-label="Lista de atividades"
          onClick={() => setChosen(!open)}
          className="flex min-h-11 w-11 items-center justify-center lg:min-h-9"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            className={`size-3 ${open ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M2 4l4 4 4-4" />
          </svg>
        </button>
      </div>
      <ul id={listId} hidden={!open} aria-label="Atividades existentes" className="py-1">
        {activities.map(({ id, name }) => {
          const current = id === openActivity?.id;
          return (
            <li key={id}>
              <Link
                href={`${ACTIVITIES}/${id}`}
                aria-current={current ? "page" : undefined}
                onClick={onNavigate}
                className={`flex min-h-11 items-center py-1 pr-4 pl-9 text-sm break-words hover:bg-paper lg:min-h-8 ${
                  current ? "font-semibold text-accent-ink" : "text-ink"
                }`}
              >
                {name}
              </Link>
            </li>
          );
        })}
      </ul>
    </li>
  );
}

function Links({
  items,
  activities,
  pathname,
  onNavigate,
}: {
  items: AdminNavItem[];
  activities: ActivityLink[];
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
              if (item.href === ACTIVITIES && activities.length)
                return (
                  <ActivitiesItem
                    key={item.href}
                    item={item}
                    activities={activities}
                    pathname={pathname}
                    onNavigate={onNavigate}
                  />
                );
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
export function AdminNav({
  items,
  activities,
}: {
  items: AdminNavItem[];
  activities: ActivityLink[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  // O menu desliza por si: a entrada aberta fica à vista, sem mexer na página.
  useEffect(() => {
    const box = navRef.current?.parentElement;
    const link = navRef.current?.querySelector('[aria-current="page"]');
    if (!box || !link) return;
    const [outer, inner] = [box.getBoundingClientRect(), link.getBoundingClientRect()];
    if (inner.top < outer.top) box.scrollTop -= outer.top - inner.top + 16;
    else if (inner.bottom > outer.bottom) box.scrollTop += inner.bottom - outer.bottom + 16;
  }, [pathname]);

  return (
    <>
      <nav ref={navRef} aria-label="Painel" className="hidden lg:block">
        <Links items={items} activities={activities} pathname={pathname} />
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
            <Links
              items={items}
              activities={activities}
              pathname={pathname}
              onNavigate={() => setOpen(false)}
            />
          </nav>
        ) : null}
      </div>
    </>
  );
}
