import { describe, expect, it } from "vitest";
import {
  formatEventDate,
  formatDayMonth,
  formatNewsDate,
  lisbonDate,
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

describe("conversão entre campos do formulário e UTC", () => {
  it("converte hora de verão e de inverno de Lisboa", async () => {
    const { lisbonInputToIso } = await import("@/lib/format/dates");
    expect(lisbonInputToIso("2026-07-15", "21:30")).toBe("2026-07-15T20:30:00.000Z");
    expect(lisbonInputToIso("2026-12-15", "21:30")).toBe("2026-12-15T21:30:00.000Z");
    expect(lisbonInputToIso("2026-07-15", "00:00")).toBe("2026-07-14T23:00:00.000Z");
  });
  it("recusa datas e horas inválidas", async () => {
    const { lisbonInputToIso } = await import("@/lib/format/dates");
    expect(lisbonInputToIso("2026-02-30", "10:00")).toBeNull();
    expect(lisbonInputToIso("2026-02-10", "25:00")).toBeNull();
    expect(lisbonInputToIso("ontem", "10:00")).toBeNull();
  });
  it("converte UTC para os campos em hora de Lisboa", async () => {
    const { isoToLisbonInput } = await import("@/lib/format/dates");
    expect(isoToLisbonInput("2026-07-15T20:30:00.000Z")).toEqual({
      date: "2026-07-15",
      time: "21:30",
    });
    expect(isoToLisbonInput("2026-12-31T23:30:00.000Z")).toEqual({
      date: "2026-12-31",
      time: "23:30",
    });
  });
});

describe("lisbonDate", () => {
  it("usa o dia de Lisboa, não o de UTC", () => {
    // 23:30 UTC de 30 de junho já é 1 de julho em Lisboa (hora de verão).
    expect(lisbonDate(new Date("2026-06-30T23:30:00Z"))).toBe("2026-07-01");
    expect(lisbonDate(new Date("2026-12-22T10:00:00Z"))).toBe("2026-12-22");
  });
});

describe("formatDayMonth", () => {
  it("escreve o dia e o mês por extenso", () => {
    expect(formatDayMonth("2027-09-07")).toBe("7 de setembro");
  });
});
