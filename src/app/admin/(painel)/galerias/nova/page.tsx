import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NewGalleryForm } from "@/components/admin/gallery-form";
import { requireStaff } from "@/lib/auth/session";
import { lisbonDate } from "@/lib/format/dates";

export const metadata: Metadata = {
  title: "Nova galeria",
  robots: { index: false, follow: false },
};

export default function NewGalleryPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
      <Link href="/admin/galerias" className="underline underline-offset-4">
        Voltar às galerias
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Nova galeria</h1>
      <p className="mt-2 text-muted">
        Depois de criar, acrescenta as fotografias na página seguinte.
      </p>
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
      <NewGalleryForm today={lisbonDate(new Date())} />
    </div>
  );
}
