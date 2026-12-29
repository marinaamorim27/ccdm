"use client";

import type { ReactNode } from "react";
import { useHashTabs } from "@/components/use-hash-tabs";

export type ActivityTab = { id: string; title: string; content: ReactNode };

/**
 * Separadores da página de uma atividade. O separador aberto fica no endereço
 * (#jogadores), para se poder partilhar. O conteúdo de todos vem do servidor;
 * sem JavaScript aparecem todos seguidos.
 */
export function ActivityTabs({ label, tabs }: { label: string; tabs: ActivityTab[] }) {
  const { active, open, onKeyDown, listRef } = useHashTabs(tabs.map((tab) => tab.id));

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
