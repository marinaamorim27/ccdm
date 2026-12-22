import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PersonForm } from "@/components/admin/person-form";
import { requireStaff } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Nova pessoa", robots: { index: false, follow: false } };

export default function NewPersonPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/pessoas" className="underline underline-offset-4">
        Voltar às pessoas
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Nova pessoa</h1>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Form />
      </Suspense>
    </main>
  );
}

async function Form() {
  await requireStaff("direcao");
  return (
    <div className="mt-6">
      <PersonForm
        id={null}
        photo={null}
        initial={{ name: "", bio: "", photo_media_id: "", is_public: "" }}
      />
    </div>
  );
}
