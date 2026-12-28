"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import {
  CheckboxField,
  SelectField,
  SubmitButton,
  TextField,
} from "@/components/admin/form-fields";
import { FormMessages } from "@/components/admin/form-messages";
import { PhotoPicker } from "@/components/admin/photo-picker";
import type { PhotoOption } from "@/lib/admin/media/options";
import { needsConsent, type ListKind } from "@/lib/activities/sections";
import {
  saveSection,
  saveSectionItem,
  type ItemFormState,
  type SectionFormState,
} from "@/lib/admin/sections/actions";
import type { ItemValues, SectionValues } from "@/lib/admin/sections/schema";

export function SectionForm({
  id,
  activityId,
  initial,
  kinds,
  idPrefix,
}: {
  id: string | null;
  activityId: string;
  initial: SectionValues;
  /** Tipos que ainda se podem acrescentar (só num separador novo). */
  kinds: { value: string; label: string }[];
  idPrefix: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<SectionFormState, FormData>(saveSection, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  useEffect(() => {
    if (state.status === "saved") router.refresh();
  }, [state, router]);

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {id ? (
        <>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="kind" value={initial.kind} />
        </>
      ) : null}
      <input type="hidden" name="activity_id" value={activityId} />
      <FormMessages
        saved={state.status === "saved" ? state.message : null}
        error={state.status === "error" ? state.message : null}
      />
      {id ? null : (
        <SelectField
          label="O que mostrar"
          name="kind"
          id={`${idPrefix}-tipo`}
          required
          defaultValue={values.kind}
          options={[{ value: "", label: "Escolha…" }, ...kinds]}
          error={errors.kind}
        />
      )}
      <TextField
        label="Nome do separador"
        name="title"
        id={`${idPrefix}-nome`}
        required
        maxLength={40}
        defaultValue={values.title}
        error={errors.title}
        hint="Por exemplo, Jogadores, Peças ou Livros lidos."
      />
      {id && initial.kind === "classificacao" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              label="Lugar"
              name="league_position"
              id={`${idPrefix}-lugar`}
              inputMode="numeric"
              maxLength={2}
              defaultValue={values.league_position}
              error={errors.league_position}
            />
            <TextField
              label="Pontos"
              name="league_points"
              id={`${idPrefix}-pontos`}
              inputMode="numeric"
              maxLength={3}
              defaultValue={values.league_points}
              error={errors.league_points}
            />
            <TextField
              label="Jogos"
              name="league_played"
              id={`${idPrefix}-jogos`}
              inputMode="numeric"
              maxLength={2}
              defaultValue={values.league_played}
              error={errors.league_played}
            />
          </div>
          <TextField
            label="Campeonato"
            name="league_name"
            id={`${idPrefix}-campeonato`}
            maxLength={150}
            defaultValue={values.league_name}
            error={errors.league_name}
          />
          <TextField
            label="Ligação para a tabela completa"
            name="league_url"
            id={`${idPrefix}-tabela`}
            type="url"
            maxLength={500}
            defaultValue={values.league_url}
            error={errors.league_url}
            hint="A página da classificação no site da associação."
          />
          <p className="text-sm text-muted">
            Sem o lugar preenchido, o separador não aparece. Ao guardar, o site mostra a data de
            hoje como data de atualização.
          </p>
        </>
      ) : null}
      <CheckboxField
        key={`${idPrefix}-${values.is_visible}`}
        label="Mostrar no site"
        name="is_visible"
        id={`${idPrefix}-visivel`}
        defaultChecked={values.is_visible === "on"}
      />
      <div>
        <SubmitButton pending={pending}>
          {id ? "Guardar separador" : "Acrescentar separador"}
        </SubmitButton>
      </div>
    </form>
  );
}

const TEXT: Record<
  ListKind,
  { title: string; detail: string; detailHint: string; date: string | null; add: string }
> = {
  equipas: {
    title: "Nome do jogador",
    detail: "Posição",
    detailHint: "Por exemplo, Guarda-redes ou Médio.",
    date: null,
    add: "Acrescentar jogador",
  },
  pessoas: {
    title: "Nome da pessoa",
    detail: "Função",
    detailHint: "Por exemplo, Treinador, Guarda-redes ou Atriz.",
    date: null,
    add: "Acrescentar pessoa",
  },
  livros: {
    title: "Título do livro",
    detail: "Autor",
    detailHint: "Quem escreveu o livro.",
    date: "Quando foi lido",
    add: "Acrescentar livro",
  },
  lista: {
    title: "Título",
    detail: "Descrição",
    detailHint: "Uma frase curta.",
    date: "Ano ou data",
    add: "Acrescentar à lista",
  },
};

export function SectionItemForm({
  id,
  sectionId,
  kind,
  initial,
  photo,
  idPrefix,
}: {
  id: string | null;
  sectionId: string;
  kind: ListKind;
  initial: ItemValues;
  photo: PhotoOption | null;
  idPrefix: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ItemFormState, FormData>(saveSectionItem, {
    status: "idle",
  });
  const values = state.status === "idle" ? initial : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};
  useEffect(() => {
    if (state.status === "saved") router.refresh();
  }, [state, router]);
  const text = TEXT[kind];
  const field = (name: string) => `${idPrefix}-${name}`;

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <input type="hidden" name="section_id" value={sectionId} />
      <FormMessages
        saved={state.status === "saved" ? state.message : null}
        error={state.status === "error" ? state.message : null}
      />
      <TextField
        label={text.title}
        name="title"
        id={field("titulo")}
        required
        maxLength={200}
        defaultValue={values.title}
        error={errors.title}
      />
      <TextField
        label={text.detail}
        name="detail"
        id={field("detalhe")}
        maxLength={300}
        defaultValue={values.detail}
        error={errors.detail}
        hint={text.detailHint}
      />
      {text.date ? (
        <TextField
          label={text.date}
          name="date_label"
          id={field("data")}
          maxLength={60}
          defaultValue={values.date_label}
          error={errors.date_label}
          hint="Por exemplo, 2026 ou Dezembro de 2026."
        />
      ) : null}
      {kind === "livros" ? (
        <>
          <TextField
            label="Nota do grupo"
            name="rating"
            id={field("nota")}
            inputMode="decimal"
            maxLength={4}
            defaultValue={values.rating}
            error={errors.rating}
            hint="De 0 a 10, por exemplo 8 ou 7,5."
          />
          <CheckboxField
            key={`${field("proximo")}-${values.is_next}`}
            label="É o próximo livro"
            name="is_next"
            id={field("proximo")}
            defaultChecked={values.is_next === "on"}
            hint="Aparece em primeiro lugar. Depois do encontro, tire o visto e escreva a nota."
          />
        </>
      ) : null}
      {needsConsent(kind) ? (
        <CheckboxField
          key={`${field("autorizou")}-${values.is_public}`}
          label="Autorizou aparecer no site"
          name="is_public"
          id={field("autorizou")}
          defaultChecked={values.is_public === "on"}
          hint="Sem autorização, o nome e a fotografia ficam só no painel. No caso de menores, a autorização é dos pais."
        />
      ) : null}
      {needsConsent(kind) ? (
        <PhotoPicker name="photo_media_id" label="Fotografia" initial={photo} round />
      ) : null}
      {errors.photo_media_id ? (
        <p className="text-sm font-medium text-accent-ink">{errors.photo_media_id}</p>
      ) : null}
      <div>
        <SubmitButton pending={pending}>{id ? "Guardar alterações" : text.add}</SubmitButton>
      </div>
    </form>
  );
}
