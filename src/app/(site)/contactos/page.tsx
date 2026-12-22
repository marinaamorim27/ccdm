import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { connection } from "next/server";
import { Suspense } from "react";
import { ContactForm } from "@/components/site/contact-form";
import { EmptyNote, PageHero, Section, container } from "@/components/site/page-parts";
import { newStartToken } from "@/lib/contact/config";
import { subjectFromParam } from "@/lib/contact/schema";
import { listContacts } from "@/lib/data/public";
import { PENDING_TEXT } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Contactos",
  description: "Contactos do CCDM e formulário para enviar uma mensagem à direção.",
  path: "/contactos",
});

/** O formulário depende do pedido: assunto do endereço e código de tempo assinado agora. */
async function ContactFormLoader({
  searchParams,
}: {
  searchParams: PageProps<"/contactos">["searchParams"];
}) {
  const subject = subjectFromParam((await searchParams).assunto);
  await connection();
  let token: string;
  try {
    token = newStartToken();
  } catch {
    return <EmptyNote>De momento não é possível enviar mensagens pelo site.</EmptyNote>;
  }
  return (
    <ContactForm
      startToken={token}
      subject={subject}
      turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null}
    />
  );
}

export default async function ContactsPage({ searchParams }: PageProps<"/contactos">) {
  const contacts = await listContacts();
  // min-h-svh: o formulário chega em streaming; o rodapé começa abaixo do ecrã e não salta
  // quando o conteúdo aparece (estabilidade do layout no telemóvel).
  return (
    <main id="conteudo" tabIndex={-1} className="min-h-svh flex-1">
      <PageHero title="Contactos" />
      <div className={`${container} grid gap-14 py-12 md:grid-cols-12 md:py-16`}>
        <Section id="contactos-clube" title="Contactos do clube" className="md:col-span-5">
          {contacts.length === 0 ? (
            <EmptyNote>{PENDING_TEXT}</EmptyNote>
          ) : (
            <dl className="space-y-6">
              {contacts.map((contact) => (
                <div key={`${contact.kind}:${contact.label}:${contact.value}`}>
                  <dt className="text-sm text-muted">{contact.label}</dt>
                  <dd className="mt-0.5 text-xl break-words">
                    {contact.href ? (
                      <a href={contact.href} className="underline underline-offset-4">
                        {contact.value}
                      </a>
                    ) : (
                      contact.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </Section>
        <Section id="mensagem" title="Enviar uma mensagem" className="md:col-span-7">
          <Suspense fallback={<p className="text-lg text-muted">A preparar o formulário…</p>}>
            <ContactFormLoader searchParams={searchParams} />
          </Suspense>
        </Section>
      </div>
    </main>
  );
}
