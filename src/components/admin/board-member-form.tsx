"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { SelectField, SubmitButton, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { saveBoardMember, type BoardMemberFormState } from "@/lib/admin/board/actions";
import type { BoardMemberValues } from "@/lib/admin/board/schema";

export function BoardMemberForm({
  id,
  initial,
  people,
  idPrefix,
}: {
  id: string | null;
  initial: BoardMemberValues;
  people: { value: string; label: string }[];
  /** Prefixo dos ids dos campos: há vários formulários na mesma página. */
  idPrefix: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<BoardMemberFormState, FormData>(saveBoardMember, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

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
        options={[{ value: "", label: "Escolha…" }, ...people]}
        error={errors.person_id}
        hint="Quem não autorizou aparecer no site fica de fora da página «Sobre»."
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
        error={errors.term_label}
        hint="Por exemplo, 2025–2027."
      />
      <div>
        <SubmitButton pending={pending}>{id ? "Guardar alterações" : "Acrescentar"}</SubmitButton>
      </div>
    </form>
  );
}
