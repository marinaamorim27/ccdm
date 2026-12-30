import { describe, expect, it } from "vitest";
import { parseScheduleForm } from "@/lib/admin/schedules/schema";
import { parseStaffForm } from "@/lib/admin/staff/schema";
import { parseTeamForm } from "@/lib/admin/teams/schema";

const PERSON = "6f1c2d3e-4b5a-4c7d-8e9f-0a1b2c3d4e5f";

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

const schedule = (values: Record<string, string> = {}) =>
  form({ weekday: "2", start_time: "18:30", end_time: "20:00", ...values });

describe("parseScheduleForm", () => {
  it("aceita um horário simples", () => {
    const result = parseScheduleForm(schedule());
    expect(result.ok).toBe(true);
    if (result.ok)
      expect(result.data).toMatchObject({
        weekday: 2,
        start_time: "18:30",
        end_time: "20:00",
        team_id: null,
        location_id: null,
        valid_from: null,
        valid_until: null,
      });
  });

  it("o fim tem de ser depois do início", () => {
    const result = parseScheduleForm(schedule({ end_time: "18:30" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.end_time).toBe("O fim tem de ser depois do início.");
  });

  it("recusa um dia da semana fora de 1 a 7", () => {
    const result = parseScheduleForm(schedule({ weekday: "8" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.weekday).toBe("Escolha o dia.");
  });

  it("«Válido até» não pode ser antes de «A partir de»", () => {
    const result = parseScheduleForm(
      schedule({ valid_from: "2027-01-10", valid_until: "2027-01-05" }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.fieldErrors.valid_until).toBe(
        "«Válido até» não pode ser antes de «A partir de».",
      );
  });

  it("um horário não se agenda", () => {
    const result = parseScheduleForm(schedule({ intent: "schedule" }));
    expect(result.ok).toBe(false);
  });
});

describe("parseTeamForm", () => {
  it("exige o nome", () => {
    const result = parseTeamForm(form({ name: "" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.name).toBe("Escreva o nome.");
  });

  it("«Em atividade» marcado fica verdadeiro", () => {
    const result = parseTeamForm(form({ name: "Seniores", is_active: "on" }));
    expect(result.ok && result.data.is_active).toBe(true);
  });
});

describe("parseStaffForm", () => {
  it("exige a pessoa", () => {
    const result = parseStaffForm(form({ person_id: "", role_label: "Treinador" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.person_id).toBe("Escolha a pessoa.");
  });

  it("aceita uma função", () => {
    const result = parseStaffForm(form({ person_id: PERSON, role_label: " Treinador " }));
    expect(result.ok && result.data.role_label).toBe("Treinador");
  });
});
