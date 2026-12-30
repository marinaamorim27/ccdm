import { formatEventDate } from "@/lib/format/dates";

type Props = { iso: string; allDay?: boolean; className?: string };

/** Data de um evento por extenso, dentro de `<time>`, na hora de Portugal. */
export function EventDateText({ iso, allDay = false, className }: Props) {
  const date = formatEventDate(iso);
  const time = allDay ? null : date.time;
  return (
    <time dateTime={date.dateTime} className={className}>
      {date.weekday}, {date.day} de {date.month}
      {time ? `, ${time}` : ""}
    </time>
  );
}
