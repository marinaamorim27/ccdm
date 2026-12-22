import { Barlow, Big_Shoulders } from "next/font/google";

/*
 * Fontes descarregadas no build e servidas pelo próprio site (sem pedidos
 * ao Google no browser): Big Shoulders nos títulos, Barlow no texto.
 */
export const bigShoulders = Big_Shoulders({
  subsets: ["latin"],
  weight: ["700", "900"],
  variable: "--fonte-cartaz",
  display: "swap",
});

export const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--fonte-cartaz-texto",
  display: "swap",
});

export const fontVariables = [bigShoulders, barlow].map((font) => font.variable).join(" ");
