"use client";

import { useActionState, useState, type ComponentProps } from "react";
import { TextArea, TextField } from "@/components/admin/form-fields";
import { EditorCard, EditorFrame } from "@/components/admin/editor-frame";
import { RadioCards } from "@/components/admin/radio-cards";
import { deleteResult, saveResult, type ResultFormState } from "@/lib/admin/results/actions";
import type { OptionGroup } from "@/lib/admin/results/queries";
import type { ResultValues } from "@/lib/admin/results/schema";
import type { DisplayStatus } from "@/lib/admin/status";
import { formKey } from "@/lib/admin/form-key";

const KIND_OPTIONS = [
  { value: "jogo", label: "Jogo", help: "Adversário e marcador." },
  {
    value: "classificacao",
    label: "Classificação",
    help: "Para provas sem adversário, por exemplo «2.º lugar, 100 m».",
  },
];

const VENUE_OPTIONS = [
  { value: "casa", label: "Casa", help: "Jogo em casa." },
  { value: "fora", label: "Fora", help: "Jogo fora." },
  { value: "neutro", label: "Neutro", help: "Campo neutro." },
];

export function ResultForm(props: ComponentProps<typeof ResultFormFields>) {
  return <ResultFormFields key={formKey(props.initial, props.display)} {...props} />;
}

function ResultFormFields({
  id,
  initial,
  display,
  heading,
  canDelete = false,
  teams,
}: {
  id: string | null;
  initial: ResultValues;
  display: DisplayStatus | null;
  /** Equipa e data, ou "Novo resultado". */
  heading: string;
  canDelete?: boolean;
  teams: OptionGroup[];
}) {
  const [state, action, pending] = useActionState<ResultFormState, FormData>(saveResult, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  const [kind, setKind] = useState(values.kind || "jogo");
  const [dirty, setDirty] = useState(false);
  const markDirty = () => setDirty(true);

  return (
    <EditorFrame
      action={action}
      id={id}
      back={{ href: "/admin/resultados", label: "Resultados" }}
      heading={heading}
      state={display}
      error={state.status === "error" ? state.message : null}
      pending={pending}
      dirty={dirty}
      onDirty={markDirty}
      remove={
        id && canDelete
          ? {
              id,
              title: heading,
              note: "o resultado sai do site e do painel.",
              action: deleteResult,
            }
          : null
      }
      aside={
        <EditorCard title="Detalhes">
          {" "}
          <TextField
            label="Competição"
            name="competition"
            maxLength={150}
            defaultValue={values.competition}
            error={errors.competition}
          />
          <TextArea
            label="Notas"
            name="notes"
            rows={2}
            maxLength={1000}
            defaultValue={values.notes}
            error={errors.notes}
          />
        </EditorCard>
      }
    >
      <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="team_id" className="font-medium">
            Equipa
          </label>
          <select
            key={values.team_id}
            id="team_id"
            name="team_id"
            required
            defaultValue={values.team_id}
            aria-invalid={errors.team_id ? true : undefined}
            aria-describedby={errors.team_id ? "team_id-erro" : undefined}
            className="h-11 w-full border border-ink/30 bg-white px-3 text-base aria-[invalid=true]:border-2 aria-[invalid=true]:border-accent-ink"
          >
            <option value="">Escolha…</option>
            {teams.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {errors.team_id ? (
            <p id="team_id-erro" className="text-sm font-medium text-accent-ink">
              {errors.team_id}
            </p>
          ) : null}
        </div>
        <TextField
          label="Data"
          name="played_on"
          type="date"
          required
          defaultValue={values.played_on}
          error={errors.played_on}
        />
      </div>
      <RadioCards
        key={`tipo-${values.kind}`}
        name="kind"
        legend="Tipo de resultado"
        options={KIND_OPTIONS}
        defaultValue={values.kind || "jogo"}
        error={errors.kind}
        onChange={setKind}
      />
      <div hidden={kind !== "jogo"} className="flex flex-col gap-6">
        <TextField
          label="Adversário"
          name="opponent"
          maxLength={150}
          defaultValue={values.opponent}
          error={errors.opponent}
        />
        <RadioCards
          key={`local-${values.venue}`}
          name="venue"
          legend="Local do jogo"
          options={VENUE_OPTIONS}
          defaultValue={values.venue}
          error={errors.venue}
        />
        <div className="grid grid-cols-2 gap-4">
          <TextField
            label="Marcados"
            name="score_for"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={3}
            required
            defaultValue={values.score_for}
            error={errors.score_for}
          />
          <TextField
            label="Sofridos"
            name="score_against"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={3}
            required
            defaultValue={values.score_against}
            error={errors.score_against}
          />
        </div>
      </div>
      <div hidden={kind !== "classificacao"}>
        <TextField
          label="Texto da classificação"
          name="result_text"
          maxLength={300}
          required
          defaultValue={values.result_text}
          error={errors.result_text}
          hint="Por exemplo, «2.º lugar, 100 m»."
        />
      </div>
    </EditorFrame>
  );
}
