import { CONTACT_KIND_LABEL, type ContactKind } from "@/lib/admin/contacts/schema";
import { ROLE_LABEL, type Role } from "@/lib/auth/roles";
import { SUBJECTS, type Subject } from "@/lib/contact/schema";
import { formatNewsDate, isoToLisbonInput } from "@/lib/format/dates";

/** As tabelas com histórico (triggers em supabase/migrations/…_historico.sql). */
export const AUDITED_TABLES = [
  "profiles",
  "media",
  "locations",
  "people",
  "board_members",
  "activities",
  "activity_staff",
  "activity_sections",
  "activity_section_items",
  "programs",
  "teams",
  "schedules",
  "news",
  "events",
  "results",
  "galleries",
  "gallery_items",
  "pages",
  "contact_information",
  "contact_messages",
] as const;
export type AuditedTable = (typeof AUDITED_TABLES)[number];
export type AuditAction = "insert" | "update" | "delete" | "publish" | "unpublish" | "role_change";

export function isAuditedTable(value: unknown): value is AuditedTable {
  return AUDITED_TABLES.includes(value as AuditedTable);
}

type Gender = "o" | "a";
export const TABLE_LABEL: Record<AuditedTable, { noun: string; article: Gender }> = {
  profiles: { noun: "perfil", article: "o" },
  media: { noun: "fotografia", article: "a" },
  locations: { noun: "local", article: "o" },
  people: { noun: "pessoa", article: "a" },
  board_members: { noun: "membro da direção", article: "o" },
  activities: { noun: "atividade", article: "a" },
  activity_staff: { noun: "responsável", article: "o" },
  activity_sections: { noun: "separador", article: "o" },
  activity_section_items: { noun: "elemento de separador", article: "o" },
  programs: { noun: "programa", article: "o" },
  teams: { noun: "equipa", article: "a" },
  schedules: { noun: "horário", article: "o" },
  news: { noun: "notícia", article: "a" },
  events: { noun: "evento", article: "o" },
  results: { noun: "resultado", article: "o" },
  galleries: { noun: "galeria", article: "a" },
  gallery_items: { noun: "fotografia da galeria", article: "a" },
  pages: { noun: "página", article: "a" },
  contact_information: { noun: "contacto", article: "o" },
  contact_messages: { noun: "mensagem", article: "a" },
};

const VERB: Record<AuditAction, string> = {
  insert: "criou",
  update: "alterou",
  delete: "eliminou",
  publish: "publicou",
  unpublish: "retirou do site",
  role_change: "mudou a função de",
};

/** O nome guardado no histórico, tal como se pode mostrar. */
function displayLabel(table: AuditedTable, label: string | null): string | null {
  if (table === "media") return null; // o nome guardado é o caminho do ficheiro
  if (table === "contact_messages") {
    const subject = /^Mensagem \((\w+)\)$/.exec(label ?? "")?.[1];
    return subject && subject in SUBJECTS ? SUBJECTS[subject as Subject] : null;
  }
  return label?.trim() || null;
}

type Entry = {
  action: AuditAction;
  table: AuditedTable;
  label: string | null;
  changes?: Record<string, unknown>;
};

/** Numa mudança de perfil: só o estado mudou? Devolve o novo estado. */
function activeChangeOnly(changes: Record<string, unknown> | undefined): boolean | null {
  if (!changes || "role" in changes) return null;
  const change = changes.is_active as { depois?: unknown } | undefined;
  return typeof change?.depois === "boolean" ? change.depois : null;
}

/** A frase em duas partes: o verbo ("publicou") e o conteúdo ("a notícia «Festa»"). */
export function describeParts({ action, table, label, changes }: Entry): {
  verb: string;
  object: string;
} {
  const name = displayLabel(table, label);
  if (action === "role_change") {
    const active = activeChangeOnly(changes);
    const verb =
      active === null ? VERB.role_change : active ? "reativou a conta de" : "desativou a conta de";
    return { verb, object: name ? `«${name}»` : "um perfil sem nome" };
  }
  const { noun, article } = TABLE_LABEL[table];
  if (!name) return { verb: VERB[action], object: `${article === "a" ? "uma" : "um"} ${noun}` };
  return { verb: VERB[action], object: `${article} ${noun} «${name}»` };
}

/** "publicou a notícia «Festa»", "criou um horário", "mudou a função de «Maria»". */
export function describeEntry(entry: Entry): string {
  const { verb, object } = describeParts(entry);
  return `${verb} ${object}`;
}

export const FIELD_LABEL: Record<string, string> = {
  title: "Título",
  name: "Nome",
  label: "Nome",
  value: "Valor",
  summary: "Resumo",
  excerpt: "Resumo",
  body: "Texto",
  status: "Estado",
  published_at: "Data de publicação",
  starts_at: "Início",
  ends_at: "Fim",
  taken_on: "Data",
  description: "Descrição",
  slug: "Endereço",
  kind: "Tipo",
  url: "Ligação",
  is_public: "Mostrar no site",
  sort_order: "Ordem",
  cover_media_id: "Fotografia",
  photo_media_id: "Fotografia",
  media_id: "Fotografia",
  position: "Posição",
  caption: "Legenda",
  alt_text: "Texto alternativo",
  role: "Função",
  detail: "Detalhe",
  date_label: "Data",
  rating: "Nota",
  is_next: "Próximo livro",
  is_visible: "Mostrar no site",
  league_name: "Campeonato",
  league_position: "Lugar",
  league_points: "Pontos",
  league_played: "Jogos",
  league_url: "Ligação para a tabela",
  league_updated_on: "Atualizado em",
  is_featured: "Em destaque na página inicial",
  is_active: "Conta ativa",
  full_name: "Nome",
  subject: "Assunto",
  handled_by: "Tratada por",
  handled_at: "Tratada em",
  seo_title: "Título para pesquisa",
  seo_description: "Descrição para pesquisa",
  location_id: "Local",
  activity_id: "Atividade",
  event_id: "Evento",
  team_id: "Equipa",
  gallery_id: "Galeria",
  person_id: "Pessoa",
  weekday: "Dia da semana",
  start_time: "Hora de início",
  end_time: "Hora de fim",
  term_label: "Mandato",
  address: "Morada",
  category: "Categoria",
  operating_status: "Funcionamento",
  info_for_guardians: "Informação para os pais",
};

const STATUS_VALUE: Record<string, string> = {
  draft: "rascunho",
  published: "publicado",
  archived: "retirado",
  novo: "nova",
  lido: "lida",
  respondido: "respondida",
  arquivado: "arquivada",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_SHOWN = 120;

/** Um valor simples formatado, ou `null` quando só se pode dizer "alterado". */
function formatValue(field: string, value: unknown): string | null {
  if (value === null || value === undefined || value === "") return "vazio";
  if (typeof value === "boolean") return value ? "sim" : "não";
  if (typeof value === "number") return String(value);
  if (typeof value !== "string") return null;
  if (UUID.test(value)) return null;
  if (field === "status" && value in STATUS_VALUE) return STATUS_VALUE[value];
  if (field === "role" && value in ROLE_LABEL) return ROLE_LABEL[value as Role];
  if (field === "kind" && value in CONTACT_KIND_LABEL)
    return CONTACT_KIND_LABEL[value as ContactKind];
  if (field === "subject" && value in SUBJECTS) return SUBJECTS[value as Subject];
  if (ISO_DATE_TIME.test(value)) return `${formatNewsDate(value)}, ${isoToLisbonInput(value).time}`;
  if (ISO_DATE.test(value)) return formatNewsDate(`${value}T12:00:00Z`);
  if (value.length > MAX_SHOWN) return null;
  return value;
}

/** Uma linha de "Ver o que mudou": nome do campo em português e o que mudou. */
export function formatChange(field: string, change: unknown): { label: string; text: string } {
  const label = FIELD_LABEL[field];
  if (!label) return { label: "Outro campo", text: "alterado" };
  if (change && typeof change === "object" && "antes" in change && "depois" in change) {
    const before = formatValue(field, change.antes);
    const after = formatValue(field, change.depois);
    if (before !== null && after !== null) return { label, text: `${before} → ${after}` };
  }
  return { label, text: "alterado" };
}

const ADMIN_PAGE: Partial<Record<AuditedTable, (id: string) => string>> = {
  news: (id) => `/admin/noticias/${id}`,
  events: (id) => `/admin/eventos/${id}`,
  galleries: (id) => `/admin/galerias/${id}`,
  activities: (id) => `/admin/atividades/${id}`,
  people: (id) => `/admin/pessoas/${id}`,
  results: (id) => `/admin/resultados/${id}`,
  locations: (id) => `/admin/locais/${id}`,
  media: (id) => `/admin/fotografias/${id}`,
  board_members: () => "/admin/direcao",
  pages: () => "/admin/paginas",
  contact_information: () => "/admin/contactos",
  contact_messages: (id) => `/admin/mensagens/${id}`,
};

/** Página do painel onde se vê o conteúdo (quem chama confirma que ainda existe). */
export function adminHref(table: AuditedTable, recordId: string): string | null {
  const page = ADMIN_PAGE[table];
  return page && UUID.test(recordId) ? page(recordId) : null;
}
