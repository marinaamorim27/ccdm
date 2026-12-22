"use client";

import { useId, useState, type ReactNode } from "react";

/**
 * Uma linha de uma lista com "Editar", que abre o formulário no próprio
 * sítio, por baixo do resumo. `openInitially` mantém-no aberto (por exemplo,
 * num formulário novo).
 */
export function InlineEditor({
  summary,
  editLabel = "Editar",
  closeLabel = "Fechar",
  openInitially = false,
  children,
}: {
  summary: ReactNode;
  editLabel?: string;
  closeLabel?: string;
  openInitially?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(openInitially);
  const panelId = useId();
  return (
    <div className="border-b border-ink/15 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">{summary}</div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="min-h-11 px-3 font-medium underline underline-offset-4"
        >
          {open ? closeLabel : editLabel}
        </button>
      </div>
      <div id={panelId} hidden={!open} className="mt-3">
        {children}
      </div>
    </div>
  );
}
