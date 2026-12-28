"use client";

import { useActionState, useState, type ComponentProps } from "react";
import { TextArea, TextField } from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { RadioCards } from "@/components/admin/radio-cards";
import { saveResult, type ResultFormState } from "@/lib/admin/results/actions";
import type { OptionGroup } from "@/lib/admin/results/queries";
import type { ResultValues } from "@/lib/admin/results/schema";
import type { ContentStatus } from "@/lib/admin/status";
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

const primary = "min-h-11 bg-ink px-5 font-semibold text-white disabled:opacity-60";
const secondary = "min-h-11 border-2 border-ink bg-white px-4 font-medium disabled:opacity-60";

export function ResultForm(props: ComponentProps<typeof ResultFormFields>) {
  return <ResultFormFields key={formKey(props.initial, props.status)} {...props} />;
}

function ResultFormFields({
  id,
  initial,
  status,
  teams,
}: {
  id: string | null;
  initial: ResultValues;
  status: ContentStatus | null;
  teams: OptionGroup[];
}) {
  const [state, action, pending] = useActionState<ResultFormState, FormData>(saveResult, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  const [kind, setKind] = useState(values.kind || "jogo");
  const live = status === "published";

  return (
    <form action={action} noValidate className="flex flex-col gap-6">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <FormMessages error={state.status === "error" ? state.message : null} />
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
      <div className="flex flex-wrap gap-3">
        {live ? (
          <>
            <button type="submit" name="intent" value="save" disabled={pending} className={primary}>
              Guardar alterações
            </button>
            <button
              type="submit"
              name="intent"
              value="unpublish"
              disabled={pending}
              className={secondary}
            >
              Retirar do site
            </button>
          </>
        ) : (
          <>
            <button
              type="submit"
              name="intent"
              value="publish"
              disabled={pending}
              className={primary}
            >
              Publicar
            </button>
            <button
              type="submit"
              name="intent"
              value="save"
              disabled={pending}
              className={secondary}
            >
              Guardar rascunho
            </button>
          </>
        )}
      </div>
    </form>
  );
}
