"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

const VISIBLE_MS = 5000;

const ToastContext = createContext<(message: string) => void>(() => {});

/** Fecha a caixa de edição onde o formulário está; null fora de uma caixa. */
export const EditorContext = createContext<(() => void) | null>(null);

/** Aviso curto ("Guardado com sucesso."), fixo no ecrã para se ver em qualquer ponto da página. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ key: number; message: string } | null>(null);
  const show = useCallback(
    (message: string) => setToast((current) => ({ key: (current?.key ?? 0) + 1, message })),
    [],
  );
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <ToastContext value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center"
      >
        {toast ? (
          <p
            key={toast.key}
            data-aviso
            className="flex items-center gap-3 bg-ink px-5 py-3 font-semibold text-white shadow-lg"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0">
              <circle cx="12" cy="12" r="12" fill="#2f7d4f" />
              <path d="m6.5 12.5 3.5 3.5 7.5-8" fill="none" stroke="white" strokeWidth="2.5" />
            </svg>
            {toast.message}
          </p>
        ) : null}
      </div>
    </ToastContext>
  );
}

/**
 * Envolve uma ação de gravar: quando corre bem, mostra o aviso, fecha a caixa
 * onde o formulário está e pede os dados novos, sem sair do sítio. Corre logo
 * a seguir à resposta (e não num efeito) porque a linha ou o formulário podem
 * desaparecer da página no mesmo instante em que os dados novos chegam.
 */
export function useSaving<S extends { status: string }>(
  action: (previous: S, formData: FormData) => Promise<S>,
  onSaved?: () => void,
): (previous: S, formData: FormData) => Promise<S> {
  const router = useRouter();
  const toast = useContext(ToastContext);
  const closeEditor = useContext(EditorContext);
  return async (previous, formData) => {
    const next = await action(previous, formData);
    if (next.status === "saved" && "message" in next) {
      onSaved?.();
      closeEditor?.();
      toast(String(next.message));
      router.refresh();
    }
    return next;
  };
}
