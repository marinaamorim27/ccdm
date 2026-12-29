import { lisbonDate } from "@/lib/format/dates";

/** Época de Natal: de 1 de dezembro ao Dia de Reis (6 de janeiro), todos os anos, em Lisboa. */
export function isChristmasSeason(date: Date): boolean {
  const monthDay = lisbonDate(date).slice(5);
  return monthDay >= "12-01" || monthDay <= "01-06";
}
