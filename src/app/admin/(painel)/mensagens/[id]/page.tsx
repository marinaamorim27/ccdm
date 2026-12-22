import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { MarkRead } from "@/components/admin/mark-read";
import { isUuid } from "@/lib/admin/fields";
import { deleteMessage, setMessageStatus } from "@/lib/admin/messages/actions";
import { getMessage } from "@/lib/admin/messages/queries";
import {
  MESSAGE_STATUS_LABEL,
  replyMailto,
  RETENTION_NOTE,
  type MessageStatus,
} from "@/lib/admin/messages/rules";
import { requireStaff } from "@/lib/auth/session";
import { SUBJECTS } from "@/lib/contact/schema";
import { formatNewsDate, isoToLisbonInput } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mensagem", robots: { index: false, follow: false } };

const ACTIONS: { status: MessageStatus; label: string }[] = [
  { status: "respondido", label: "Marcar como respondida" },
  { status: "arquivado", label: "Arquivar" },
  { status: "novo", label: "Marcar como nova" },
];

const dateTime = (iso: string) => `${formatNewsDate(iso)}, ${isoToLisbonInput(iso).time}`;

export default function MessagePage(props: PageProps<"/admin/mensagens/[id]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/mensagens" className="underline underline-offset-4">
        Voltar às mensagens
      </Link>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Message params={props.params} />
      </Suspense>
    </main>
  );
}

async function Message({ params }: Pick<PageProps<"/admin/mensagens/[id]">, "params">) {
  await requireStaff("direcao");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const message = await createClient().then((supabase) => getMessage(supabase, id));
  if (!message) notFound();
  const subject = SUBJECTS[message.subject];

  return (
    <>
      {message.status === "novo" ? <MarkRead id={message.id} /> : null}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold break-words">{message.name}</h1>
        <span className="inline-block bg-paper-deep px-2 py-0.5 text-sm font-medium">
          {MESSAGE_STATUS_LABEL[message.status]}
        </span>
      </div>
      <dl className="mt-6 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
        <dt className="font-medium">Assunto</dt>
        <dd>{subject}</dd>
        <dt className="font-medium">Email</dt>
        <dd className="break-all">
          <a href={`mailto:${message.email}`} className="underline underline-offset-4">
            {message.email}
          </a>
        </dd>
        {message.phone ? (
          <>
            <dt className="font-medium">Telefone</dt>
            <dd>
              <a
                href={`tel:${message.phone.replace(/[^\d+]/g, "")}`}
                className="underline underline-offset-4"
              >
                {message.phone}
              </a>
            </dd>
          </>
        ) : null}
        <dt className="font-medium">Recebida</dt>
        <dd>{dateTime(message.createdAt)}</dd>
        <dt className="font-medium">Consentimento</dt>
        <dd>Aceitou a política de privacidade em {dateTime(message.consentAt)}</dd>
        {message.handledAt ? (
          <>
            <dt className="font-medium">Tratada</dt>
            <dd>
              {message.handledBy ? `${message.handledBy}, ` : ""}
              {dateTime(message.handledAt)}
            </dd>
          </>
        ) : null}
      </dl>
      <div className="mt-6 border-l-4 border-ink/30 bg-white px-4 py-4 break-words whitespace-pre-line">
        {message.message}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={replyMailto(message.email, subject)}
          className="inline-flex min-h-11 items-center bg-ink px-5 font-semibold text-white"
        >
          Responder por email
        </a>
        {ACTIONS.filter((action) => action.status !== message.status).map((action) => (
          <form key={action.status} action={setMessageStatus}>
            <input type="hidden" name="id" value={message.id} />
            <input type="hidden" name="status" value={action.status} />
            <button
              type="submit"
              className="min-h-11 border-2 border-ink bg-white px-4 font-medium"
            >
              {action.label}
            </button>
          </form>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted">{RETENTION_NOTE}</p>
      <section aria-labelledby="eliminar" className="mt-10 border-t border-ink/15 pt-6">
        <h2 id="eliminar" className="font-semibold">
          Eliminar mensagem
        </h2>
        <p className="mt-1 text-sm text-muted">A mensagem é apagada de vez.</p>
        <div className="mt-3">
          <ConfirmDelete
            title={`Mensagem de ${message.name}`}
            id={message.id}
            action={deleteMessage}
          />
        </div>
      </section>
    </>
  );
}
