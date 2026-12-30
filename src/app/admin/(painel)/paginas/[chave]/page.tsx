import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageForm } from "@/components/admin/page-form";
import { isPageKey, PAGE_CATALOG } from "@/lib/admin/pages/catalog";
import { getPageAdmin } from "@/lib/admin/pages/queries";
import { requireStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Página", robots: { index: false, follow: false } };

export default function EditPagePage(props: PageProps<"/admin/paginas/[chave]">) {
  return (
    <main id="conteudo" tabIndex={-1} className="w-full">
      <Suspense fallback={<p className="px-4 py-8 text-muted lg:px-8">A carregar…</p>}>
        <Editor params={props.params} />
      </Suspense>
    </main>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/paginas/[chave]">, "params">) {
  await requireStaff("direcao");
  const { chave } = await params;
  if (!isPageKey(chave)) notFound();
  const entry = PAGE_CATALOG.find((page) => page.key === chave)!;
  const page = await createClient().then((supabase) => getPageAdmin(supabase, chave));

  return (
    <PageForm
      pageKey={chave}
      name={entry.name}
      where={entry.where}
      initial={page.values}
      body={page.body}
      cover={page.cover}
      display={page.display}
      publishedLabel={page.publishedLabel}
    />
  );
}
