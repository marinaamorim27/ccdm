"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { EditorCard, EditorFrame, PublicLink } from "@/components/admin/editor-frame";
import { SelectField, TextArea, TextField } from "@/components/admin/form-fields";
import { PhotoPicker } from "@/components/admin/photo-picker";
import { RadioCards } from "@/components/admin/radio-cards";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { useSaving } from "@/components/admin/saving";
import {
  deleteActivity,
  saveActivity,
  type ActivityFormState,
} from "@/lib/admin/activities/actions";
import { OPERATING_OPTIONS, type ActivityValues } from "@/lib/admin/activities/schema";
import type { PhotoOption } from "@/lib/admin/media/options";
import type { DisplayStatus } from "@/lib/admin/status";
import type { RichTextDoc } from "@/lib/richtext/schema";
import { CATEGORY_LABEL } from "@/lib/site";
import { formKey } from "@/lib/admin/form-key";
import { useHashTabs } from "@/components/use-hash-tabs";

export type ActivityFormInitial = {
  id: string | null;
  values: ActivityValues;
  body: RichTextDoc;
  cover: PhotoOption | null;
  display: DisplayStatus | null;
  publishedLabel: string | null;
};

const CATEGORY_OPTIONS = (["desporto", "cultura", "outro"] as const).map((value) => ({
  value,
  label: CATEGORY_LABEL[value],
}));

/** Um separador do painel da atividade, a seguir a "Informação". */
export type ActivityPanel = { id: string; title: string; content: ReactNode };

/** Onde se acrescentam e ordenam os separadores da página no site. */
export const PAGE_PANEL = "pagina";

type FieldsProps = ComponentProps<typeof ActivityFormFields>;

/**
 * Página de uma atividade. "Informação" é o formulário; os outros separadores
 * vêm do servidor e ficam montados, para não se perder o que se está a escrever.
 */
export function ActivityForm({
  panels = [],
  ...props
}: Omit<FieldsProps, "dirty" | "setDirty" | "tabs"> & { panels?: ActivityPanel[] }) {
  const [dirty, setDirty] = useState(false);
  // Dados gravados mais recentes só entram no formulário se não houver nada por guardar.
  const latest = formKey(props.initial);
  const [shown, setShown] = useState(latest);
  if (latest !== shown && !dirty) setShown(latest);

  const all = [{ id: "informacao", title: "Informação" }, ...panels];
  const { active, open, onKeyDown, listRef } = useHashTabs(all.map((tab) => tab.id));

  // No telemóvel a lista desliza: o separador aberto fica sempre à vista.
  useEffect(() => {
    const tab = listRef.current?.children[active] as HTMLElement | undefined;
    const box = listRef.current?.parentElement;
    if (tab && box)
      box.scrollTo({
        left: tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2,
        behavior: "instant",
      });
  }, [active, listRef]);

  // Um separador acabado de criar em "Página no site" abre logo, para se
  // preencher; ao eliminar o que está aberto, volta-se a essa página.
  const ids = all.map((tab) => tab.id);
  const key = ids.join(" ");
  const previous = useRef({ key, openId: ids[active] });
  useEffect(() => {
    const before = previous.current;
    const now = key.split(" ");
    previous.current = { key, openId: now[active] };
    if (before.key === key) return;
    const known = before.key.split(" ");
    const created = now.findIndex((id) => !known.includes(id));
    const page = now.indexOf(PAGE_PANEL);
    if (created !== -1 && before.openId === PAGE_PANEL) openTab(created);
    else if (page !== -1 && !now.includes(before.openId)) openTab(page);
  });

  function openTab(index: number) {
    open(index);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  const list = (
    <div
      data-abas-painel
      className="overflow-x-auto border-b border-ink/15 bg-white px-4 lg:sticky lg:top-30 lg:z-10 lg:px-8"
    >
      <div
        ref={listRef}
        role="tablist"
        aria-label="Partes da atividade"
        onKeyDown={onKeyDown}
        className="flex w-max gap-6"
      >
        {all.map((tab, index) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`aba-${tab.id}`}
            aria-selected={index === active}
            aria-controls={`parte-${tab.id}`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => openTab(index)}
            className={`min-h-12 border-b-4 pt-1 whitespace-nowrap ${
              index === active
                ? "border-accent font-semibold text-ink"
                : "border-transparent text-ink hover:text-accent-ink"
            }`}
          >
            {tab.title}
            {index === 0 && dirty ? (
              <span className="text-sm font-normal text-accent-ink"> (por guardar)</span>
            ) : null}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <ActivityFormFields
        key={shown}
        {...props}
        dirty={dirty}
        setDirty={setDirty}
        tabs={
          panels.length
            ? { list, active: active === 0, panelId: "parte-informacao", tabId: "aba-informacao" }
            : undefined
        }
      />
      {panels.map((panel, index) => (
        <div
          key={panel.id}
          role="tabpanel"
          id={`parte-${panel.id}`}
          aria-labelledby={`aba-${panel.id}`}
          hidden={index + 1 !== active}
          className="max-w-4xl px-4 py-6 lg:px-8"
        >
          {panel.content}
        </div>
      ))}
    </>
  );
}

function ActivityFormFields({
  initial,
  locations,
  canEdit,
  dirty,
  setDirty,
  removeDetails,
  tabs,
}: {
  initial: ActivityFormInitial;
  locations: { value: string; label: string }[];
  /** Falso para quem só pode ver (o editor): campos desativados e sem gravação. */
  canEdit: boolean;
  /** Há alterações por guardar? */
  dirty: boolean;
  setDirty: (dirty: boolean) => void;
  /** O que mais é apagado ao eliminar a atividade. */
  removeDetails?: ReactNode;
  tabs?: ComponentProps<typeof EditorFrame>["tabs"];
}) {
  const [state, action, pending] = useActionState<ActivityFormState, FormData>(
    useSaving(saveActivity, () => setDirty(false)),
    { status: "idle" },
  );
  const markDirty = () => setDirty(true);
  const values = state.status === "idle" ? initial.values : state.values;
  const errors = state.status === "error" ? state.fieldErrors : {};

  return (
    <EditorFrame
      action={action}
      id={initial.id}
      back={{ href: "/admin/atividades", label: "Atividades" }}
      heading={initial.id ? initial.values.name : "Nova atividade"}
      state={initial.display}
      view={
        initial.display === "publicado" ? (
          <PublicLink href={`/atividades/${initial.values.slug}`} />
        ) : null
      }
      notice={
        canEdit ? null : (
          <p className="border-l-4 border-ink/40 bg-white px-4 py-3">
            Só a Direção altera os dados da atividade.
          </p>
        )
      }
      readOnly={!canEdit}
      tabs={tabs}
      error={state.status === "error" ? state.message : null}
      pending={pending}
      dirty={dirty}
      onDirty={markDirty}
      scheduleError={errors.schedule_date}
      scheduleDefault={{ date: values.schedule_date, time: values.schedule_time }}
      publishedLabel={initial.publishedLabel}
      moreError={Boolean(errors.slug || errors.summary)}
      moreSummary="Resumo, endereço"
      remove={
        initial.id && canEdit
          ? {
              id: initial.id,
              title: initial.values.name,
              note: "só se não houver resultados. Se houver, retire do site ou marque como Inativa.",
              details: removeDetails,
              action: deleteActivity,
            }
          : null
      }
      aside={
        <>
          <EditorCard>
            <PhotoPicker name="cover_media_id" initial={initial.cover} onChange={markDirty} wide />
            {errors.cover_media_id ? (
              <p className="text-sm font-medium text-accent-ink">{errors.cover_media_id}</p>
            ) : null}
          </EditorCard>
          <EditorCard>
            <SelectField
              label="Categoria"
              name="category"
              required
              defaultValue={values.category}
              options={[{ value: "", label: "Escolha…" }, ...CATEGORY_OPTIONS]}
              error={errors.category}
            />
            <SelectField
              label="Local habitual"
              name="location_id"
              defaultValue={values.location_id}
              options={[{ value: "", label: "Nenhum" }, ...locations]}
              error={errors.location_id}
            />
          </EditorCard>
        </>
      }
      more={
        <>
          <TextArea
            label="Resumo"
            name="summary"
            rows={3}
            maxLength={300}
            defaultValue={values.summary}
            hint="Aparece na lista de atividades. Até 300 caracteres."
            error={errors.summary}
          />
          <TextField
            label="Endereço"
            name="slug"
            maxLength={120}
            defaultValue={values.slug}
            error={errors.slug}
            hint={
              <>
                Fica em /atividades/{values.slug || "…"}. Se ficar vazio, é criado a partir do nome.
                {initial.display === "publicado"
                  ? " Mudar o endereço de uma atividade publicada quebra as ligações já partilhadas."
                  : null}
              </>
            }
          />
        </>
      }
    >
      <TextField
        label="Nome"
        name="name"
        required
        maxLength={120}
        defaultValue={values.name}
        error={errors.name}
      />
      <RadioCards
        key={`estado-${values.operating_status}`}
        name="operating_status"
        legend="Estado de funcionamento"
        options={OPERATING_OPTIONS}
        defaultValue={values.operating_status}
        error={errors.operating_status}
        onChange={markDirty}
      />
      <RichTextEditor name="body" initial={initial.body} error={errors.body} readOnly={!canEdit} />
    </EditorFrame>
  );
}
