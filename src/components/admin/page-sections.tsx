import { AddBox, Section } from "@/components/admin/activity-sections";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { InlineEditor } from "@/components/admin/inline-editor";
import { MoveButtons } from "@/components/admin/move-buttons";
import { SectionForm, SectionItemForm } from "@/components/admin/section-form";
import {
  formatRating,
  isListKind,
  isRepeatable,
  needsConsent,
  SECTION_KIND_LABEL,
  SECTION_KINDS,
  SECTION_SOURCE,
  type ListKind,
} from "@/lib/activities/sections";
import type { PhotoOption } from "@/lib/admin/media/options";
import type { ActivityEditable, PageSectionAdmin } from "@/lib/admin/activities/queries";
import {
  deleteSection,
  deleteSectionItem,
  moveSection,
  moveSectionItem,
} from "@/lib/admin/sections/actions";

/** Escolha dos separadores da página da atividade no site, e as listas próprias. */
export function PageSections({ activity }: { activity: ActivityEditable }) {
  const { sections, canEdit } = activity;
  const used = new Set(sections.map((section) => section.kind));
  const kinds = SECTION_KINDS.filter((kind) => isRepeatable(kind) || !used.has(kind)).map(
    (kind) => ({
      value: kind,
      label: SECTION_KIND_LABEL[kind],
    }),
  );
  return (
    <Section
      id="separadores"
      title="Separadores da página"
      intro={
        canEdit
          ? "Escolha o que a página desta atividade mostra, e por que ordem. O primeiro separador é sempre «Sobre». Um separador vazio não aparece no site."
          : "Só a Direção altera os separadores."
      }
    >
      <ul className="border-t border-ink/15">
        {sections.map((section, index) => {
          const summary = (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="font-semibold break-words">{section.title}</span>
                {section.isVisible ? null : (
                  <span className="text-accent-ink"> (não aparece no site)</span>
                )}
                <span className="block text-sm text-muted">{SECTION_SOURCE[section.kind]}</span>
              </span>
              {canEdit ? (
                <MoveButtons
                  id={section.id}
                  label={section.title}
                  action={moveSection}
                  first={index === 0}
                  last={index === sections.length - 1}
                />
              ) : null}
            </div>
          );
          return (
            <li key={section.id}>
              {canEdit ? (
                <InlineEditor summary={summary} name={section.id}>
                  {isListKind(section.kind) ? (
                    <Items section={section} kind={section.kind} />
                  ) : null}
                  <SectionForm
                    id={section.id}
                    activityId={activity.id}
                    idPrefix={`separador-${section.id}`}
                    kinds={[]}
                    initial={{
                      kind: section.kind,
                      title: section.title,
                      is_visible: section.isVisible ? "on" : "",
                      ...section.league,
                    }}
                  />
                  <div className="mt-4">
                    <ConfirmDelete
                      title={section.title}
                      id={section.id}
                      action={deleteSection}
                      details={
                        isListKind(section.kind) ? (
                          <p>Tudo o que está nesta lista também é apagado.</p>
                        ) : (
                          <p>Só o separador sai da página. O conteúdo continua no painel.</p>
                        )
                      }
                    />
                  </div>
                </InlineEditor>
              ) : (
                <div className="border-b border-ink/15 py-3">{summary}</div>
              )}
            </li>
          );
        })}
      </ul>
      {canEdit ? (
        <AddBox label="Acrescentar separador">
          <SectionForm
            id={null}
            activityId={activity.id}
            idPrefix="novo-separador"
            kinds={kinds}
            initial={{
              kind: "",
              title: "",
              is_visible: "on",
              league_name: "",
              league_position: "",
              league_points: "",
              league_played: "",
              league_url: "",
            }}
          />
        </AddBox>
      ) : null}
    </Section>
  );
}

/** Quem já tem fotografia mostra-a; quem não tem fica com um círculo vazio. */
function Portrait({ photo }: { photo: PhotoOption | null }) {
  const shape = "flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full";
  if (photo)
    return (
      <span className={`${shape} bg-ink/10`} title="Com fotografia">
        {photo.thumbUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- endereço assinado, de curta duração
          <img src={photo.thumbUrl} alt="" className="size-full object-cover object-[50%_25%]" />
        ) : null}
        <span className="sr-only">Com fotografia</span>
      </span>
    );
  return (
    <span
      className={`${shape} border-2 border-dashed border-ink/30 text-ink/40`}
      title="Sem fotografia"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0z" />
      </svg>
      <span className="sr-only">Sem fotografia</span>
    </span>
  );
}

function Items({ section, kind }: { section: PageSectionAdmin; kind: ListKind }) {
  const { items } = section;
  return (
    <div className="mb-8 border-l-4 border-ink/15 pl-4">
      {items.length === 0 ? <p>A lista ainda está vazia.</p> : null}
      <ul>
        {items.map((item, index) => (
          <li key={item.id}>
            <InlineEditor
              summary={
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-3">
                    {needsConsent(kind) ? <Portrait photo={item.photo} /> : null}
                    <span className="min-w-0">
                      <span className="font-semibold break-words">{item.title}</span>
                      {item.isPublic ? null : (
                        <span className="text-accent-ink"> (não aparece no site)</span>
                      )}
                      <span className="block text-sm text-muted">
                        {[
                          item.detail,
                          item.dateLabel,
                          item.isNext ? "Próximo livro" : null,
                          item.rating === null ? null : `${formatRating(item.rating)}/10`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                  </span>
                  <MoveButtons
                    id={item.id}
                    label={item.title}
                    action={moveSectionItem}
                    first={index === 0}
                    last={index === items.length - 1}
                  />
                </div>
              }
            >
              <SectionItemForm
                id={item.id}
                sectionId={section.id}
                kind={kind}
                idPrefix={`elemento-${item.id}`}
                initial={{
                  title: item.title,
                  detail: item.detail,
                  date_label: item.dateLabel,
                  rating: item.rating === null ? "" : formatRating(item.rating),
                  is_next: item.isNext ? "on" : "",
                  is_public: item.isPublic ? "on" : "",
                  photo_media_id: item.photo?.id ?? "",
                }}
                photo={item.photo}
              />
              <div className="mt-4">
                <ConfirmDelete title={item.title} id={item.id} action={deleteSectionItem} />
              </div>
            </InlineEditor>
          </li>
        ))}
      </ul>
      <AddBox label={kind === "equipas" ? "Acrescentar jogador" : "Acrescentar à lista"}>
        <SectionItemForm
          id={null}
          sectionId={section.id}
          kind={kind}
          idPrefix={`novo-elemento-${section.id}`}
          initial={{
            title: "",
            detail: "",
            date_label: "",
            rating: "",
            is_next: "",
            is_public: "",
            photo_media_id: "",
          }}
          photo={null}
        />
      </AddBox>
    </div>
  );
}
