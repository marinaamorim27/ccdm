import { Alegreya, Alegreya_Sans, Barlow, Big_Shoulders } from "next/font/google";

/*
 * Fontes descarregadas no build e servidas pelo próprio site (sem pedidos
 * ao Google no browser). As duas primeiras pertencem à proposta A
 * ("Cartaz"), as duas últimas à proposta B ("Jornal da terra"). Depois da
 * escolha da direção, fica só o par escolhido.
 */
export const bigShoulders = Big_Shoulders({
  subsets: ["latin"],
  weight: ["700", "900"],
  variable: "--fonte-cartaz",
  display: "swap",
});

export const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--fonte-cartaz-texto",
  display: "swap",
});

export const alegreya = Alegreya({
  subsets: ["latin"],
  variable: "--fonte-jornal",
  display: "swap",
});

export const alegreyaSans = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--fonte-jornal-texto",
  display: "swap",
});

export const fontVariables = [bigShoulders, barlow, alegreya, alegreyaSans]
  .map((font) => font.variable)
  .join(" ");
