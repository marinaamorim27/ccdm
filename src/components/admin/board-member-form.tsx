"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { SelectField, SubmitButton, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { saveBoardMember, type BoardMemberFormState } from "@/lib/admin/board/actions";
import { availablePeople, type BoardSeat } from "@/lib/admin/board/available";
import type { BoardMemberValues } from "@/lib/admin/board/schema";

export function BoardMemberForm({
  id,
  initial,
  people,
  seats,
  idPrefix,
}: {
  id: string | null;
  initial: BoardMemberValues;
  people: { value: string; label: string }[];
  /** Quem já está em cada mandato: sai da lista de pessoas desse mandato. */
  seats: BoardSeat[];
  /** Prefixo dos ids dos campos: há vários formulários na mesma página. */
  idPrefix: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<BoardMemberFormState, FormData>(saveBoardMember, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

  // O mandato escrito decide quem ainda se pode escolher.
  const [term, setTerm] = useState(initial.term_label);
  const available = availablePeople(people, seats, term, id);

  useEffect(() => {
    if (state.status === "saved") router.refresh();
  }, [state, router]);

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <FormMessages
        saved={state.status === "saved" ? state.message : null}
        error={state.status === "error" ? state.message : null}
      />
      <SelectField
        label="Pessoa"
        name="person_id"
        id={`${idPrefix}-pessoa`}
        required
        defaultValue={values.person_id}
        options={[{ value: "", label: "Escolha…" }, ...available]}
        error={errors.person_id}
        hint={
          people.length > 0 && available.length === 0
            ? "Todas as pessoas registadas já estão neste mandato."
            : "Quem já está neste mandato não aparece aqui. Quem não autorizou aparecer no site fica de fora da página «Sobre»."
        }
      />
      <TextField
        label="Cargo"
        name="position"
        id={`${idPrefix}-cargo`}
        required
        maxLength={100}
        defaultValue={values.position}
        error={errors.position}
      />
      <TextField
        label="Mandato"
        name="term_label"
        id={`${idPrefix}-mandato`}
        required
        maxLength={50}
        defaultValue={values.term_label}
        onChange={(event) => setTerm(event.target.value)}
        error={errors.term_label}
        hint="Por exemplo, 2025–2027."
      />
      <div>
        <SubmitButton pending={pending}>{id ? "Guardar alterações" : "Acrescentar"}</SubmitButton>
      </div>
    </form>
  );
}
