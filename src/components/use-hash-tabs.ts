"use client";

import { useRef, useSyncExternalStore, type KeyboardEvent } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/**
 * Separadores com o que está aberto no endereço (#horarios), para se poder
 * partilhar e recarregar a página. Setas, Início e Fim mudam de separador.
 */
export function useHashTabs(ids: string[]) {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1),
    () => "",
  );
  const listRef = useRef<HTMLDivElement>(null);
  const active = Math.max(0, ids.indexOf(hash));

  function open(index: number) {
    // Com `null`, o Next fica a saber do endereço novo; com o estado dele, ignorava a
    // mudança e repunha o antigo (sem o separador) ao atualizar os dados.
    // replaceState não avisa quem ouve "hashchange": avisa-se aqui.
    window.history.replaceState(null, "", `#${ids[index]}`);
    window.dispatchEvent(new Event("hashchange"));
  }

  function onKeyDown(event: KeyboardEvent) {
    const last = ids.length - 1;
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

  return { active, open, onKeyDown, listRef };
}
