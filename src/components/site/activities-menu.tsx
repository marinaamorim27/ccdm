"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

type Item = { href: string; label: string };

/**
 * "Atividades" no menu do topo: o nome abre a lista completa e a seta (ou
 * passar o rato) mostra cada atividade. Fecha com Escape, ao sair e ao escolher.
 */
export function ActivitiesMenu({
  item,
  activities,
  linkClassName,
}: {
  item: Item;
  activities: Item[];
  linkClassName: string;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      if (rootRef.current?.contains(document.activeElement)) buttonRef.current?.focus();
    }
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative flex items-center gap-1"
      onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setOpen(false)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <Link href={item.href} className={linkClassName} onClick={() => setOpen(false)}>
        {item.label}
      </Link>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Ver as ${item.label.toLowerCase()}`}
        // Com o rato, a lista já abriu ao passar por cima: o clique não a fecha.
        onClick={(event) => setOpen((value) => (event.detail > 0 ? true : !value))}
        className="flex size-6 items-center justify-center"
      >
        <svg aria-hidden="true" viewBox="0 0 12 8" className="w-2.5 fill-none stroke-current">
          <path d="M1 1.5l5 5 5-5" strokeWidth="2" />
        </svg>
      </button>
      {/* O espaço de cima faz parte da lista, para o rato não a perder no caminho. */}
      <div id={panelId} hidden={!open} className="absolute top-full -left-4 pt-4">
        <ul className="min-w-56 border-t-4 border-accent bg-night pb-2 shadow-lg">
          {activities.map((activity) => (
            <li key={activity.href}>
              <Link
                href={activity.href}
                onClick={() => setOpen(false)}
                className="block px-4 py-2.5 text-on-night hover:text-accent-on-night hover:underline"
              >
                {activity.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
