import type { Metadata } from "next";

/**
 * Propostas visuais da página inicial (Fase 3). Os conteúdos são exemplos,
 * por isso a área não é indexada, avisa em todas as páginas que não é o site
 * publicado e não tem ligações a partir do site. Apagada depois da escolha.
 */
export const metadata: Metadata = {
  title: "Propostas da página inicial",
  robots: { index: false, follow: false },
};

export default function PropostasLayout({ children }: LayoutProps<"/propostas">) {
  return (
    <>
      <p
        role="note"
        className="sticky top-0 z-50 bg-[#fff36b] px-4 py-2 text-center text-sm font-medium text-ink"
      >
        Exemplo de proposta visual: os conteúdos são fictícios e esta não é a página publicada.
      </p>
      {children}
    </>
  );
}
