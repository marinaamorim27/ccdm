import type { Metadata } from "next";
import { Suspense } from "react";
import { LocationForm } from "@/components/admin/location-form";
import { requireStaff } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Novo local", robots: { index: false, follow: false } };

export default function NewLocationPage() {
  return (
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
        <Form />
      </Suspense>
    </main>
  );
}

async function Form() {
  await requireStaff("editor");
  return <LocationForm id={null} initial={{ name: "", address: "", maps_url: "", notes: "" }} />;
}
