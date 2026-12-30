"use client";

import Link from "next/link";
import Script from "next/script";
import { useActionState, useEffect, useRef } from "react";
import { sendContactMessage } from "@/lib/contact/actions";
import { MESSAGE_MAX, SUBJECTS, type ContactField, type Subject } from "@/lib/contact/schema";
import type { ContactFormState } from "@/lib/contact/state";

const field =
  "mt-1 block w-full border-2 border-ink bg-white px-3 py-2.5 text-lg text-ink aria-[invalid=true]:border-accent-ink";
const label = "block font-semibold";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 font-medium text-accent-ink">
      {message}
    </p>
  );
}

export function ContactForm({
  startToken,
  subject,
  turnstileSiteKey,
}: {
  startToken: string;
  subject: Subject;
  turnstileSiteKey: string | null;
}) {
  const [state, action, pending] = useActionState<ContactFormState, FormData>(sendContactMessage, {
    status: "idle",
  });
  const statusRef = useRef<HTMLDivElement>(null);

  // Depois de enviar, o foco passa para a mensagem de resultado (leitores de ecrã).
  useEffect(() => {
    if (state.status !== "idle") statusRef.current?.focus();
  }, [state]);

  if (state.status === "sent") {
    return (
      <div ref={statusRef} tabIndex={-1} role="status" className="border-t-4 border-ink pt-6">
        <p className="font-cartaz text-4xl font-black uppercase">Mensagem enviada</p>
        <p className="mt-3 text-lg">A direção responde por email.</p>
      </div>
    );
  }

  const errors: Partial<Record<ContactField, string>> =
    state.status === "error" ? state.fieldErrors : {};
  const values = state.status === "error" ? state.values : null;
  const describe = (name: ContactField, extra?: string) =>
    [errors[name] ? `erro-${name}` : null, extra].filter(Boolean).join(" ") || undefined;

  return (
    <form action={action} noValidate className="space-y-6">
      {state.status === "error" ? (
        <div
          ref={statusRef}
          tabIndex={-1}
          role="alert"
          data-form-error
          className="border-l-4 border-accent bg-white px-4 py-3 font-medium text-accent-ink"
        >
          {state.message}
        </div>
      ) : null}

      <input type="hidden" name="inicio" value={startToken} />
      {/* Campo armadilha: escondido de pessoas e leitores de ecrã; os robôs preenchem-no. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Não preencher</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <label htmlFor="name" className={label}>
          Nome
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          maxLength={120}
          autoComplete="name"
          defaultValue={values?.name}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={describe("name")}
          className={field}
        />
        <FieldError id="erro-name" message={errors.name} />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className={label}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            defaultValue={values?.email}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describe("email")}
            className={field}
          />
          <FieldError id="erro-email" message={errors.email} />
        </div>
        <div>
          <label htmlFor="phone" className={label}>
            Telefone <span className="font-normal text-muted">(opcional)</span>
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            maxLength={30}
            autoComplete="tel"
            defaultValue={values?.phone}
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={describe("phone")}
            className={field}
          />
          <FieldError id="erro-phone" message={errors.phone} />
        </div>
      </div>

      <div>
        <label htmlFor="subject" className={label}>
          Assunto
        </label>
        <select
          id="subject"
          name="subject"
          defaultValue={values?.subject ?? subject}
          className={field}
        >
          {Object.entries(SUBJECTS).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="message" className={label}>
          Mensagem
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={7}
          maxLength={MESSAGE_MAX}
          defaultValue={values?.message}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={describe("message")}
          className={field}
        />
        <FieldError id="erro-message" message={errors.message} />
      </div>

      <div>
        <div className="flex gap-3">
          <input
            id="consent"
            name="consent"
            type="checkbox"
            required
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={describe("consent", "aviso-dados")}
            className="mt-1 size-5 shrink-0 accent-accent-ink"
          />
          <label htmlFor="consent">
            Autorizo o CCDM a usar estes dados para responder à minha mensagem.
          </label>
        </div>
        <p id="aviso-dados" className="mt-2 ml-8 text-sm text-muted">
          As mensagens são lidas pela direção do clube e guardadas durante 12 meses. Saiba mais na{" "}
          <Link href="/privacidade" className="underline underline-offset-2">
            política de privacidade
          </Link>
          .
        </p>
        <FieldError id="erro-consent" message={errors.consent} />
      </div>

      {turnstileSiteKey ? (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js"
            strategy="afterInteractive"
          />
          <div className="cf-turnstile" data-sitekey={turnstileSiteKey} data-language="pt" />
        </>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="bg-accent-ink px-6 py-3 text-lg font-semibold text-white hover:bg-ink disabled:opacity-60"
      >
        {pending ? "A enviar…" : "Enviar mensagem"}
      </button>
    </form>
  );
}
