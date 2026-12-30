/**
 * Dados estruturados para os motores de pesquisa. O `<` é escapado para que um
 * título com "</script>" não feche o elemento (XSS).
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
