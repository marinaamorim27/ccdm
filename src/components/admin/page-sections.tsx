import { AddBox } from "@/components/admin/activity-sections";
import { Section } from "@/components/admin/list-section";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { InlineEditor } from "@/components/admin/inline-editor";
import { MovableList } from "@/components/admin/movable-list";
import { MoveButtons } from "@/components/admin/move-buttons";
import { Portrait } from "@/components/admin/portrait";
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
      add={
        canEdit
          ? {
              label: "+ Separador",
              form: (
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
              ),
            }
          : null
      }
    >
      <MovableList ids={sections.map((row) => row.id)}>
        {sections.map((section) => {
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
                <MoveButtons id={section.id} label={section.title} action={moveSection} />
              ) : null}
            </div>
          );
          return (
            <li key={section.id}>
              {canEdit ? (
                <InlineEditor summary={summary}>
                  {isListKind(section.kind) && section.kind !== "equipas" ? (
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
      </MovableList>
    </Section>
  );
}

/** Os jogadores do separador "Equipa", no mesmo sítio que os dados da equipa. */
export function PlayersSection({ activity }: { activity: ActivityEditable }) {
  const section = activity.sections.find((row) => row.kind === "equipas");
  if (!activity.canEdit) return null;
  if (!section)
    return (
      <p className="text-muted">
        Para mostrar jogadores no site, acrescente o separador da equipa em «Página no site».
      </p>
    );
  return (
    <Section
      id="jogadores"
      title="Jogadores"
      showTitle
      intro={
        section.isVisible
          ? "Só aparece no site quem autorizou."
          : "O separador da equipa está escondido no site: mostre-o em «Página no site»."
      }
      add={{ label: "+ Jogador", form: <NewItemForm section={section} kind="equipas" /> }}
    >
      <ItemRows section={section} kind="equipas" />
    </Section>
  );
}

function Items({ section, kind }: { section: PageSectionAdmin; kind: ListKind }) {
  return (
    <div className="mb-8 border-l-4 border-ink/15 pl-4">
      <ItemRows section={section} kind={kind} />
      <AddBox label="Acrescentar à lista">
        <NewItemForm section={section} kind={kind} />
      </AddBox>
    </div>
  );
}

function ItemRows({ section, kind }: { section: PageSectionAdmin; kind: ListKind }) {
  const { items } = section;
  return (
    <>
      {items.length === 0 ? <p className="py-4">A lista ainda está vazia.</p> : null}
      <MovableList ids={items.map((row) => row.id)}>
        {items.map((item) => (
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
                  <MoveButtons id={item.id} label={item.title} action={moveSectionItem} />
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
      </MovableList>
    </>
  );
}

function NewItemForm({ section, kind }: { section: PageSectionAdmin; kind: ListKind }) {
  return (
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
  );
}
