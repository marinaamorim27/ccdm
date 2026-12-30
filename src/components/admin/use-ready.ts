"use client";

import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/**
 * Falso enquanto a página ainda está a arrancar: um clique nessa altura
 * perdia-se, por isso os botões só ficam ativos depois.
 */
export function useReady(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}
