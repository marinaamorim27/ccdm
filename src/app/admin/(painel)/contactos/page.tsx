import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { ContactForm } from "@/components/admin/contact-form";
import { InlineEditor } from "@/components/admin/inline-editor";
import { Section } from "@/components/admin/list-section";
import { MovableList } from "@/components/admin/movable-list";
import { MoveButtons } from "@/components/admin/move-buttons";
import { deleteContact, moveContact } from "@/lib/admin/contacts/actions";
import { listContactsAdmin } from "@/lib/admin/contacts/queries";
import { CONTACT_KIND_LABEL } from "@/lib/admin/contacts/schema";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Contactos", robots: { index: false, follow: false } };

export default function ContactsAdminPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-4xl px-4 py-8 lg:px-8">
      <h1 className="mb-2 text-3xl font-bold">Contactos</h1>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Contacts />
      </Suspense>
    </main>
  );
}

async function Contacts() {
  await requireStaff("direcao");
  const contacts = await listContactsAdmin(await createClient());
  return (
    <Section
      id="contactos-clube"
      title="Contactos do clube"
      intro="Pela ordem em que aparecem na página «Contactos» e no rodapé."
      add={{
        label: "+ Contacto",
        form: (
          <section aria-label="Novo contacto">
            <ContactForm
              id={null}
              idPrefix="novo"
              initial={{ kind: "email", label: "", value: "", url: "", is_public: "on" }}
            />
          </section>
        ),
      }}
    >
      {contacts.length === 0 ? (
        <p className="py-4">Ainda não há contactos.</p>
      ) : (
        <MovableList ids={contacts.map((row) => row.id)}>
          {contacts.map((contact) => (
            <li key={contact.id}>
              <InlineEditor
                summary={
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="font-semibold break-words">{contact.label}</span>
                      <span className="text-sm text-muted">
                        {" "}
                        ({CONTACT_KIND_LABEL[contact.kind]})
                      </span>
                      {contact.is_public ? null : (
                        <span className="text-accent-ink"> Escondido do site</span>
                      )}
                      <span className="block break-words">{contact.value}</span>
                    </span>
                    <MoveButtons id={contact.id} label={contact.label} action={moveContact} />
                  </div>
                }
              >
                <ContactForm
                  id={contact.id}
                  idPrefix={contact.id}
                  initial={{
                    kind: contact.kind,
                    label: contact.label,
                    value: contact.value,
                    url:
                      contact.kind === "social" || contact.kind === "other"
                        ? (contact.url ?? "")
                        : "",
                    is_public: contact.is_public ? "on" : "",
                  }}
                />
                <div className="mt-4">
                  <ConfirmDelete title={contact.label} id={contact.id} action={deleteContact} />
                </div>
              </InlineEditor>
            </li>
          ))}
        </MovableList>
      )}
    </Section>
  );
}
