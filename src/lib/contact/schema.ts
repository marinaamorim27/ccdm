import { z } from "@/lib/zod";

export const SUBJECTS = {
  geral: "Pedido de informação",
  socio: "Ser sócio",
  parceria: "Parceria ou apoio",
  atividade: "Inscrição numa atividade",
} as const;

export type Subject = keyof typeof SUBJECTS;

export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 5000;

const text = (min: number, max: number, tooShort: string, tooLong: string) =>
  z.string({ error: tooShort }).trim().min(min, { error: tooShort }).max(max, { error: tooLong });

const contactSchema = z.object({
  name: text(1, 120, "Indique o seu nome.", "O nome tem no máximo 120 caracteres."),
  email: z
    .string({ error: "Indique o seu email." })
    .trim()
    .max(254, { error: "O email é demasiado longo." })
    .pipe(z.email({ error: "Indique um email válido, por exemplo nome@exemplo.pt." })),
  phone: z
    .string()
    .trim()
    .max(30, { error: "O telefone tem no máximo 30 caracteres." })
    .regex(/^[0-9+()\s-]*$/, { error: "O telefone só pode ter números, espaços e + ( ) -." })
    .optional()
    .transform((value) => (value ? value : null)),
  subject: z.enum(Object.keys(SUBJECTS) as [Subject, ...Subject[]]).catch("geral"),
  message: text(
    MESSAGE_MIN,
    MESSAGE_MAX,
    `Escreva a mensagem (pelo menos ${MESSAGE_MIN} caracteres).`,
    `A mensagem tem no máximo ${MESSAGE_MAX} caracteres.`,
  ),
  consent: z.literal("on", {
    error: "Para enviar, autorize o tratamento dos dados para responder à mensagem.",
  }),
  // Campo armadilha: invisível para as pessoas; os robôs costumam preenchê-lo.
  website: z.string().optional(),
});

export type ContactMessage = {
  name: string;
  email: string;
  phone: string | null;
  subject: Subject;
  message: string;
  /** Verdadeiro quando o campo armadilha veio preenchido. */
  trap: boolean;
};

export type ContactField = "name" | "email" | "phone" | "subject" | "message" | "consent";

export type ParseResult =
  | { success: true; data: ContactMessage }
  | { success: false; fieldErrors: Partial<Record<ContactField, string>> };

/** Valida os campos do formulário (sempre no servidor). */
export function parseContactForm(input: Record<string, unknown>): ParseResult {
  const result = contactSchema.safeParse(input);
  if (!result.success) {
    const fieldErrors: Partial<Record<ContactField, string>> = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0] as ContactField;
      fieldErrors[field] ??= issue.message;
    }
    return { success: false, fieldErrors };
  }
  const { name, email, phone, subject, message, website } = result.data;
  return {
    success: true,
    data: { name, email, phone, subject, message, trap: Boolean(website?.trim()) },
  };
}

/** Lê o assunto de ?assunto=… para pré-selecionar o formulário. */
export function subjectFromParam(value: unknown): Subject {
  return typeof value === "string" && value in SUBJECTS ? (value as Subject) : "geral";
}
