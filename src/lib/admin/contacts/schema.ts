import { z } from "@/lib/zod";
import { firstErrors, readFields } from "@/lib/admin/content-form";
import { requiredText, type FormParse } from "@/lib/admin/fields";

export const CONTACT_KINDS = ["email", "phone", "address", "social", "hours", "other"] as const;
export type ContactKind = (typeof CONTACT_KINDS)[number];

export const CONTACT_KIND_LABEL: Record<ContactKind, string> = {
  email: "Email",
  phone: "Telefone",
  address: "Morada",
  social: "Rede social",
  hours: "Horário",
  other: "Outro",
};

export const CONTACT_FIELDS = ["kind", "label", "value", "url", "is_public"] as const;
export type ContactField = (typeof CONTACT_FIELDS)[number];
export type ContactValues = Record<ContactField, string>;

export type ContactData = {
  kind: ContactKind;
  label: string;
  value: string;
  url: string | null;
  is_public: boolean;
};

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE = /^\+?[0-9 ]+$/;
const HTTPS_ONLY = "A ligação tem de começar por https://.";

const base = z.object({
  kind: z.enum(CONTACT_KINDS, { error: "Escolha um tipo da lista." }),
  label: requiredText(80, "Escreva o nome.", "O nome tem no máximo 80 caracteres."),
  value: requiredText(300, "Escreva o valor.", "O valor tem no máximo 300 caracteres."),
  url: z.string().trim().max(500, { error: "A ligação tem no máximo 500 caracteres." }),
  is_public: z.string().transform((value) => value === "on"),
});

function isHttps(value: string): boolean {
  try {
    return new URL(value).protocol === "https:" && value.startsWith("https://");
  } catch {
    return false;
  }
}

/** Valida um contacto e gera a ligação no servidor (mailto:, tel: ou https://). */
export const contactSchema = base.transform((data, ctx): ContactData => {
  const { kind, label, value, is_public } = data;
  let url: string | null = null;
  if (kind === "email") {
    if (!EMAIL.test(value) || value.length > 254)
      ctx.addIssue({ code: "custom", path: ["value"], message: "Escreva um email válido." });
    url = `mailto:${value}`;
  } else if (kind === "phone") {
    const digits = value.replace(/\D/g, "");
    if (!PHONE.test(value) || digits.length < 3)
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "Escreva só algarismos e espaços, com + no início se for internacional.",
      });
    url = `tel:${value.replace(/\s/g, "")}`;
  } else if (kind === "social" || kind === "other") {
    if (!data.url) {
      if (kind === "social")
        ctx.addIssue({
          code: "custom",
          path: ["url"],
          message: "Escreva a ligação da rede social.",
        });
    } else if (!isHttps(data.url)) {
      ctx.addIssue({ code: "custom", path: ["url"], message: HTTPS_ONLY });
    } else {
      url = data.url;
    }
  }
  return { kind, label, value, url, is_public };
});

export function parseContactForm(fd: FormData): FormParse<ContactData, ContactField> {
  const values = readFields(fd, CONTACT_FIELDS);
  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) return { ok: false, fieldErrors: firstErrors(parsed.error), values };
  return { ok: true, data: parsed.data, values };
}
