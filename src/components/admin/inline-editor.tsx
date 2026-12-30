"use client";

import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { EditorContext } from "@/components/admin/saving";
import { useReady } from "@/components/admin/use-ready";

/**
 * Uma linha de uma lista com "Editar", que abre o formulário no próprio
 * sítio, por baixo do resumo. Depois de gravar, fecha-se sozinha.
 */
export function InlineEditor({
  summary,
  editLabel = "Editar",
  closeLabel = "Fechar",
  add = false,
  resetOnSave = false,
  children,
}: {
  summary: ReactNode;
  editLabel?: string;
  closeLabel?: string;
  /** "+ Horário": botão cheio, com o formulário numa caixa por baixo. */
  add?: boolean;
  /**
   * Para acrescentar: depois de gravar, o formulário volta vazio. É logo ao
   * gravar, e não quando a lista nova chega, para não apagar o que já se
   * tiver começado a escrever a seguir.
   */
  resetOnSave?: boolean;
  children: ReactNode;
}) {
  const ready = useReady();
  const [open, setOpen] = useState(false);
  const [saves, setSaves] = useState(0);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Ao fechar, a página encolhe: a linha fica onde estava no ecrã ou, se o
  // formulário era comprido e já não se via o início, junto ao topo.
  const close = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const before = root.getBoundingClientRect().top;
    flushSync(() => {
      setOpen(false);
      setSaves((count) => count + 1);
    });
    toggleRef.current?.focus({ preventScroll: true });
    // Abaixo das barras fixas do topo (globals.css).
    const bars = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const top = bars + 80;
    const target = Math.min(Math.max(before, top), Math.max(window.innerHeight - 160, top));
    window.scrollBy({ top: root.getBoundingClientRect().top - target, behavior: "instant" });
  }, []);

  return (
    <div ref={rootRef} className={`scroll-mt-20 ${add ? "mb-4" : "border-b border-ink/15 py-3"}`}>
      <div className={`flex items-start justify-between gap-3 ${add ? "" : "flex-wrap"}`}>
        <div className="min-w-0 flex-1">{summary}</div>
        <button
          ref={toggleRef}
          type="button"
          disabled={!ready}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className={
            add && !open
              ? "min-h-11 shrink-0 bg-ink px-5 font-semibold text-white"
              : "min-h-11 shrink-0 px-3 font-medium underline underline-offset-4"
          }
        >
          {open ? closeLabel : editLabel}
        </button>
      </div>
      <div
        id={panelId}
        hidden={!open}
        className={add ? "mt-3 border border-ink/15 bg-white p-4" : "mt-3"}
      >
        <EditorContext key={resetOnSave ? saves : undefined} value={close}>
          {children}
        </EditorContext>
      </div>
    </div>
  );
}
