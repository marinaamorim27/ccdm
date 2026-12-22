import { describe, expect, it } from "vitest";
import {
  formatEventDate,
  formatNewsDate,
  formatTime,
  lisbonDayStart,
  weekdayLabel,
} from "@/lib/format/dates";

describe("formatEventDate", () => {
  it("usa a hora de Lisboa no verão (UTC+1)", () => {
    expect(formatEventDate("2026-07-04T15:30:00Z")).toMatchObject({
      day: "4",
      month: "julho",
      monthShort: "jul",
      weekday: "sábado",
      year: "2026",
      time: "16:30",
      dateTime: "2026-07-04T15:30:00Z",
    });
  });

  it("usa a hora de Lisboa no inverno (UTC+0)", () => {
    expect(formatEventDate("2026-01-10T15:30:00Z").time).toBe("15:30");
  });

  it("omite a hora quando o evento é só de dia", () => {
    expect(formatEventDate("2026-03-01T00:00:00Z").time).toBeNull();
  });
});

describe("formatNewsDate", () => {
  it("escreve a data por extenso", () => {
    expect(formatNewsDate("2026-12-14T10:00:00Z")).toBe("14 de dezembro de 2026");
  });
});

describe("lisbonDayStart", () => {
  it("início do dia em Lisboa no inverno (UTC+0)", () => {
    expect(lisbonDayStart(new Date("2027-01-17T15:00:00Z")).toISOString()).toBe(
      "2027-01-17T00:00:00.000Z",
    );
  });

  it("início do dia em Lisboa no verão (UTC+1), mesmo perto da meia-noite UTC", () => {
    expect(lisbonDayStart(new Date("2027-07-03T23:30:00Z")).toISOString()).toBe(
      "2027-07-03T23:00:00.000Z",
    );
  });
});

describe("weekdayLabel e formatTime", () => {
  it("dias ISO 8601: 1 = segunda-feira, 7 = domingo", () => {
    expect(weekdayLabel(1)).toBe("Segunda-feira");
    expect(weekdayLabel(6)).toBe("Sábado");
    expect(weekdayLabel(7)).toBe("Domingo");
  });

  it("hora da base de dados sem segundos", () => {
    expect(formatTime("19:30:00")).toBe("19:30");
    expect(formatTime("09:05")).toBe("09:05");
  });
});
