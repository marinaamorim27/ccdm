import { describe, expect, it } from "vitest";
import { formatEventDate, formatNewsDate } from "@/lib/format/dates";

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
