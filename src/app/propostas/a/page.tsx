import { HomeCartaz } from "@/components/home/cartaz/home-cartaz";
import { exampleHome } from "../dados-exemplo";

export const metadata = { title: "Proposta A: Cartaz" };

export default function PropostaAPage() {
  return <HomeCartaz content={exampleHome} homeHref="/propostas/a" />;
}
