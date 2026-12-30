/** Estado de funcionamento de uma atividade (igual ao enum `operating_status` da base de dados). */
export type OperatingStatus = "ativa" | "planeada" | "suspensa" | "inativa";

/**
 * Rótulos públicos. Só uma atividade "ativa" pode aparecer como em
 * funcionamento: uma atividade planeada nunca é apresentada como existente.
 */
export const OPERATING_STATUS_LABEL: Record<OperatingStatus, string> = {
  ativa: "Em funcionamento",
  planeada: "Planeada",
  suspensa: "Suspensa",
  inativa: "Inativa",
};
