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

/** Desvio de Lisboa em relação a UTC, em minutos, num dado instante. */
function lisbonOffsetMinutes(date: Date): number {
  const name = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    timeZoneName: "longOffset",
  })
    .formatToParts(date)
    .find((p) => p.type === "timeZoneName")?.value;
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(name ?? "");
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === "-" ? -minutes : minutes;
}

/** Meia-noite (hora de Lisboa) do dia a que pertence `date`. */
export function lisbonDayStart(date: Date): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
  const utcMidnight = new Date(`${ymd}T00:00:00Z`);
  const offset = lisbonOffsetMinutes(utcMidnight);
  return new Date(utcMidnight.getTime() - offset * 60_000);
}

const WEEKDAYS = [
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
  "Domingo",
];

/** Dia da semana ISO 8601 (1 = segunda-feira … 7 = domingo). */
export function weekdayLabel(isoWeekday: number): string {
  return WEEKDAYS[isoWeekday - 1] ?? "";
}

/** Hora guardada na base de dados ("19:30:00") como "19:30". */
export function formatTime(value: string): string {
  return value.slice(0, 5);
}
