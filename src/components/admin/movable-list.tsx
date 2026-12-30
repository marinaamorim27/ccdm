"use client";

import {
  createContext,
  Fragment,
  useContext,
  useLayoutEffect,
  useOptimistic,
  useRef,
  type ReactNode,
} from "react";
import { reorder, type Direction } from "@/lib/admin/order";

type Move = { id: string; direction: Direction };
type ListContext = {
  order: string[];
  move: (move: Move, button: HTMLButtonElement | null) => void;
};

const MovableContext = createContext<ListContext | null>(null);

/**
 * Lista com "Subir" e "Descer" (ver MoveButtons). A linha muda de lugar logo ao
 * carregar; o servidor grava a seguir e, se recusar, a linha volta atrás.
 */
export function MovableList({
  ids,
  className,
  children,
}: {
  /** Os ids das linhas, pela mesma ordem que `children`. */
  ids: string[];
  className?: string;
  children: ReactNode[];
}) {
  const [order, applyMove] = useOptimistic(
    ids,
    (current: string[], { id, direction }: Move) => reorder(current, id, direction) ?? current,
  );
  const pressed = useRef<HTMLButtonElement | null>(null);

  // Ao mudar de lugar, a linha pode perder o foco do teclado: devolve-o ao
  // botão carregado ou, se chegou ao fim da lista, ao outro botão da linha.
  const position = order.join();
  useLayoutEffect(() => {
    const button = pressed.current;
    pressed.current = null;
    if (!button || document.activeElement === button) return;
    const target = button.disabled
      ? button.closest("[data-mover]")?.querySelector<HTMLButtonElement>("button:not(:disabled)")
      : button;
    target?.focus({ preventScroll: true });
  }, [position]);

  return (
    <MovableContext
      value={{
        order,
        move: (move, button) => {
          pressed.current = button;
          applyMove(move);
        },
      }}
    >
      <ul className={className} style={{ overflowAnchor: "none" }}>
        {order.map((id) => (
          <Fragment key={id}>{children[ids.indexOf(id)]}</Fragment>
        ))}
      </ul>
    </MovableContext>
  );
}

export function useMovable(id: string) {
  const list = useContext(MovableContext);
  if (!list) throw new Error("MoveButtons tem de estar dentro de uma MovableList.");
  const index = list.order.indexOf(id);
  return { first: index <= 0, last: index === list.order.length - 1, move: list.move };
}
