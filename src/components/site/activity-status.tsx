import { OPERATING_STATUS_LABEL, type OperatingStatus } from "@/lib/activities/status";

type Props = { status: OperatingStatus; tone: "night" | "paper" };

/**
 * Estado de funcionamento de uma atividade. A diferença não depende só da
 * cor: uma atividade em funcionamento tem um marcador cheio, as restantes
 * um marcador vazio.
 */
export function ActivityStatus({ status, tone }: Props) {
  const active = status === "ativa";
  const marker = active
    ? tone === "night"
      ? "bg-accent-on-night border-accent-on-night"
      : "bg-accent border-accent"
    : tone === "night"
      ? "border-on-night-muted bg-transparent"
      : "border-muted bg-transparent";
  const text = active
    ? tone === "night"
      ? "text-on-night"
      : "text-ink"
    : tone === "night"
      ? "text-on-night-muted"
      : "text-muted";
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium ${text}`}>
      <span aria-hidden="true" className={`size-2.5 shrink-0 border-2 ${marker}`} />
      {OPERATING_STATUS_LABEL[status]}
    </span>
  );
}
