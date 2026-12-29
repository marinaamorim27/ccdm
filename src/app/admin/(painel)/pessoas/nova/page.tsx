import type { Metadata } from "next";
import { Suspense } from "react";
import { PersonForm } from "@/components/admin/person-form";
import { requireStaff } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Nova pessoa", robots: { index: false, follow: false } };

export default function NewPersonPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
        <Form />
      </Suspense>
    </main>
  );
}

async function Form() {
  await requireStaff("direcao");
  return (
    <PersonForm
      id={null}
      photo={null}
      initial={{ name: "", bio: "", photo_media_id: "", is_public: "" }}
    />
  );
}
