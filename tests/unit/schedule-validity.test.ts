import { describe, expect, it } from "vitest";
import { scheduleVisibility } from "@/lib/data/schedule";

describe("scheduleVisibility", () => {
  const today = "2026-12-22";
  it("sem datas está em vigor", () =>
    expect(scheduleVisibility(null, null, today)).toBe("current"));
  it("termina no passado: escondido", () =>
    expect(scheduleVisibility(null, "2026-12-21", today)).toBe("hidden"));
  it("termina hoje: em vigor", () =>
    expect(scheduleVisibility(null, today, today)).toBe("current"));
  it("começa no futuro: a partir de", () =>
    expect(scheduleVisibility("2027-01-05", null, today)).toBe("upcoming"));
  it("começa hoje: em vigor", () => expect(scheduleVisibility(today, null, today)).toBe("current"));
});
