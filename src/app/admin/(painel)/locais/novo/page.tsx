import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LocationForm } from "@/components/admin/location-form";
import { requireStaff } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Novo local", robots: { index: false, follow: false } };

export default function NewLocationPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/locais" className="underline underline-offset-4">
        Voltar aos locais
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Novo local</h1>
      <Suspense fallback={<p className="mt-8 text-muted">A carregar…</p>}>
        <Form />
      </Suspense>
    </main>
  );
}

async function Form() {
  await requireStaff("editor");
  return (
    <div className="mt-6">
      <LocationForm id={null} initial={{ name: "", address: "", maps_url: "", notes: "" }} />
    </div>
  );
}
