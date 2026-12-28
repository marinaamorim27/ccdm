"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { EditorContext } from "@/components/admin/saving";

const OPEN_EVENT = "ccdm:abrir-editor";

const noSubscription = () => () => {};

/**
 * Falso enquanto a página ainda está a arrancar: um clique nessa altura
 * perdia-se, por isso os botões só ficam ativos depois.
 */
function useReady(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}

/**
 * Uma linha de uma lista com "Editar", que abre o formulário no próprio
 * sítio, por baixo do resumo. Depois de gravar, fecha-se sozinha.
 */
export function InlineEditor({
  summary,
  editLabel = "Editar",
  closeLabel = "Fechar",
  name,
  resetOnSave = false,
  children,
}: {
  summary: ReactNode;
  editLabel?: string;
  closeLabel?: string;
  /** Nome para um OpenEditorButton noutro ponto da página abrir esta caixa. */
  name?: string;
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
    const target = Math.min(Math.max(before, 80), Math.max(window.innerHeight - 160, 80));
    window.scrollBy({ top: root.getBoundingClientRect().top - target, behavior: "instant" });
  }, []);

  useEffect(() => {
    if (!name) return;
    const onOpen = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== name) return;
      flushSync(() => setOpen(true));
      rootRef.current?.scrollIntoView({ block: "start" });
      toggleRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [name]);

  return (
    <div ref={rootRef} className="scroll-mt-6 border-b border-ink/15 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">{summary}</div>
        <button
          ref={toggleRef}
          type="button"
          disabled={!ready}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="min-h-11 px-3 font-medium underline underline-offset-4"
        >
          {open ? closeLabel : editLabel}
        </button>
      </div>
      <div id={panelId} hidden={!open} className="mt-3">
        <EditorContext key={resetOnSave ? saves : undefined} value={close}>
          {children}
        </EditorContext>
      </div>
    </div>
  );
}

/** Abre a caixa com este nome, noutro ponto da mesma página, e vai até lá. */
export function OpenEditorButton({ name, children }: { name: string; children: ReactNode }) {
  const ready = useReady();
  return (
    <button
      type="button"
      disabled={!ready}
      onClick={() => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: name }))}
      className="min-h-11 text-left font-semibold underline underline-offset-4"
    >
      {children}
    </button>
  );
}
