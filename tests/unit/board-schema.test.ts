import { describe, expect, it } from "vitest";
import {
  groupBoard,
  latestTerm,
  moveInBoard,
  parseBoardMemberForm,
} from "@/lib/admin/board/schema";

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(values)) fd.set(key, value);
  return fd;
}

const PERSON = "6f1c2d3e-4b5a-4c7d-8e9f-0a1b2c3d4e5f";

describe("parseBoardMemberForm", () => {
  it("exige a pessoa", () => {
    const result = parseBoardMemberForm(
      form({ person_id: "x", position: "Presidente", term_label: "2025–2027" }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.person_id).toBe("Escolha a pessoa.");
  });

  it("exige o cargo", () => {
    const result = parseBoardMemberForm(
      form({ person_id: PERSON, position: " ", term_label: "2025–2027" }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.position).toBeDefined();
  });

  it("limita o mandato a 50 caracteres", () => {
    const result = parseBoardMemberForm(
      form({ person_id: PERSON, position: "Vogal", term_label: "a".repeat(51) }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.term_label).toBeDefined();
  });

  it("aceita um membro válido", () => {
    const result = parseBoardMemberForm(
      form({ person_id: PERSON, position: " Vogal ", term_label: "2025–2027" }),
    );
    expect(result.ok && result.data).toEqual({
      person_id: PERSON,
      position: "Vogal",
      term_label: "2025–2027",
    });
  });
});

describe("latestTerm", () => {
  it("propõe o mandato do último grupo", () => {
    expect(latestTerm([{ term: "2021–2023" }, { term: "2025–2027" }])).toBe("2025–2027");
  });
  it("sem membros fica vazio", () => {
    expect(latestTerm([])).toBe("");
  });
});

describe("groupBoard", () => {
  const rows = [
    { id: "a", term_label: "2025–2027" },
    { id: "b", term_label: "2021–2023" },
    { id: "c", term_label: "2025–2027" },
  ];
  it("agrupa por mandato pela ordem do primeiro membro de cada um", () => {
    expect(groupBoard(rows)).toEqual([
      { term: "2025–2027", ids: ["a", "c"] },
      { term: "2021–2023", ids: ["b"] },
    ]);
  });
  it("move só dentro do mandato e mantém os mandatos seguidos", () => {
    expect(moveInBoard(rows, "c", "up")).toEqual(["c", "a", "b"]);
    expect(moveInBoard(rows, "a", "down")).toEqual(["c", "a", "b"]);
    expect(moveInBoard(rows, "b", "up")).toBeNull();
  });
});
