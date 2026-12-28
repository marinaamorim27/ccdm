"use client";

import { useRef, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";

export type ActivityTab = { id: string; title: string; content: ReactNode };

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/**
 * Separadores da página de uma atividade. O separador aberto fica no endereço
 * (#jogadores), para se poder partilhar. O conteúdo de todos vem do servidor;
 * sem JavaScript aparecem todos seguidos.
 */
export function ActivityTabs({ label, tabs }: { label: string; tabs: ActivityTab[] }) {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1),
    () => "",
  );
  const listRef = useRef<HTMLDivElement>(null);
  const active = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === hash),
  );

  function open(index: number) {
    // replaceState não avisa quem ouve "hashchange": avisa-se aqui.
    window.history.replaceState(window.history.state, "", `#${tabs[index].id}`);
    window.dispatchEvent(new Event("hashchange"));
  }

  function onKeyDown(event: KeyboardEvent) {
    const last = tabs.length - 1;
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    open(next);
    listRef.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
  }

  return (
    <>
      <noscript>
        <style>{".painel-separador{display:block!important}"}</style>
      </noscript>
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="flex flex-wrap gap-x-7 gap-y-1 border-b-2 border-ink"
      >
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`separador-${tab.id}`}
            aria-selected={index === active}
            aria-controls={`painel-${tab.id}`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => open(index)}
            className={`-mb-0.5 min-h-11 border-b-4 pt-2 pb-1.5 text-lg font-semibold ${
              index === active
                ? "border-accent text-ink"
                : "border-transparent text-muted hover:text-accent-ink"
            }`}
          >
            {tab.title}
          </button>
        ))}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`painel-${tab.id}`}
          aria-labelledby={`separador-${tab.id}`}
          tabIndex={0}
          className={`painel-separador pt-10 ${index === active ? "" : "hidden"}`}
        >
          <h2 className="sr-only">{tab.title}</h2>
          {tab.content}
        </div>
      ))}
    </>
  );
}
