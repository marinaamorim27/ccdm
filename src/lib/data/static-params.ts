/**
 * Com Cache Components, generateStaticParams tem de devolver pelo menos um
 * valor. Enquanto não houver nada publicado (por exemplo, no arranque do site
 * em produção), devolve-se um identificador que nunca existe e dá 404.
 */
export const PLACEHOLDER_SLUG = "sem-conteudo-publicado";

export function slugParams(slugs: string[]): { slug: string }[] {
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: PLACEHOLDER_SLUG }];
}
