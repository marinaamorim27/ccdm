const TIME_ZONE = "Europe/Lisbon";
const LOCALE = "pt-PT";

export type EventDateParts = {
  weekday: string;
  day: string;
  month: string;
  monthShort: string;
  year: string;
  /** `null` quando o evento não tem hora marcada (00:00 em Lisboa). */
  time: string | null;
  /** O valor original, para o atributo `dateTime` de `<time>`. */
  dateTime: string;
};

function part(date: Date, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, ...options }).format(date);
}

/** Partes de uma data de evento, sempre na hora de Portugal continental. */
export function formatEventDate(iso: string): EventDateParts {
  const date = new Date(iso);
  const time = part(date, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return {
    weekday: part(date, { weekday: "long" }),
    day: part(date, { day: "numeric" }),
    month: part(date, { month: "long" }),
    monthShort: part(date, { month: "short" }).replace(/\.$/, ""),
    year: part(date, { year: "numeric" }),
    time: time === "00:00" ? null : time,
    dateTime: iso,
  };
}

/** Data de publicação por extenso, por exemplo "14 de dezembro de 2026". */
export function formatNewsDate(iso: string): string {
  return part(new Date(iso), { day: "numeric", month: "long", year: "numeric" });
}
