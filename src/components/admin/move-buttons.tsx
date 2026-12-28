"use client";

import { useRef } from "react";
import { useMovable } from "@/components/admin/movable-list";
import type { Direction } from "@/lib/admin/order";

/** "Subir" e "Descer" de uma linha de uma MovableList. */
export function MoveButtons({
  id,
  label,
  action,
  fields = {},
}: {
  id: string;
  /** Nome do elemento, para os leitores de ecrã ("Subir «Futebol»"). */
  label: string;
  action: (formData: FormData) => Promise<void>;
  /** Campos escondidos extra (por exemplo, a galeria a que a fotografia pertence). */
  fields?: Record<string, string>;
}) {
  const { first, last, move } = useMovable(id);
  const upRef = useRef<HTMLButtonElement>(null);
  const downRef = useRef<HTMLButtonElement>(null);
  const button = (direction: Direction) => {
    const up = direction === "up";
    const ref = up ? upRef : downRef;
    return (
      <form
        action={async (formData) => {
          move({ id, direction }, ref.current);
          await action(formData);
        }}
      >
        <input type="hidden" name="id" value={id} />
        {Object.entries(fields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <input type="hidden" name="direction" value={direction} />
        <button
          ref={ref}
          type="submit"
          disabled={up ? first : last}
          aria-label={`${up ? "Subir" : "Descer"} «${label}»`}
          className="min-h-11 min-w-11 border border-ink/30 px-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
        >
          {up ? "Subir" : "Descer"}
        </button>
      </form>
    );
  };
  return (
    <div className="flex gap-1" data-mover>
      {button("up")}
      {button("down")}
    </div>
  );
}
