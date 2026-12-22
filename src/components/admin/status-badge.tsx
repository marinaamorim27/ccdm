import { DISPLAY_STATUS_LABEL, type DisplayStatus } from "@/lib/admin/status";

const STYLE: Record<DisplayStatus, string> = {
  publicado: "bg-ink text-white",
  agendado: "border-2 border-ink text-ink",
  rascunho: "bg-paper-deep text-ink",
  retirado: "border border-dashed border-muted text-muted",
};

export function StatusBadge({ status }: { status: DisplayStatus }) {
  return (
    <span
      className={`inline-block px-2 py-0.5 text-sm font-medium whitespace-nowrap ${STYLE[status]}`}
    >
      {DISPLAY_STATUS_LABEL[status]}
    </span>
  );
}
