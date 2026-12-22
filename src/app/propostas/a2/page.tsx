import { HomeCartaz } from "@/components/home/cartaz/home-cartaz";
import { exampleHome } from "../dados-exemplo";

export const metadata = { title: "Proposta A, cabeçalho claro" };

/** Variante da proposta A: cabeçalho claro com o emblema nas cores originais. */
export default function PropostaA2Page() {
  return <HomeCartaz content={exampleHome} homeHref="/propostas/a2" headerTone="paper" />;
}
