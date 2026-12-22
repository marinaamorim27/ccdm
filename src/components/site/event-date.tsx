import { formatEventDate } from "@/lib/format/dates";

type Props = { iso: string; className?: string };

/** Data de um evento por extenso, dentro de `<time>`, na hora de Portugal. */
export function EventDateText({ iso, className }: Props) {
  const date = formatEventDate(iso);
  return (
    <time dateTime={date.dateTime} className={className}>
      {date.weekday}, {date.day} de {date.month}
      {date.time ? `, ${date.time}` : ""}
    </time>
  );
}
