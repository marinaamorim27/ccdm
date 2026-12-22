import { HomeJornal } from "@/components/home/jornal/home-jornal";
import { exampleHome } from "../dados-exemplo";

export const metadata = { title: "Proposta B: Jornal da terra" };

export default function PropostaBPage() {
  return <HomeJornal content={exampleHome} homeHref="/propostas/b" />;
}
