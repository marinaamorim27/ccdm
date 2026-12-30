import { describe, expect, it } from "vitest";
import { availablePeople } from "@/lib/admin/board/available";

const people = [
  { value: "ana", label: "Ana" },
  { value: "rui", label: "Rui" },
];
const seats = [{ memberId: "m1", personId: "ana", term: "2025–2027" }];
const names = (term: string, memberId: string | null = null) =>
  availablePeople(people, seats, term, memberId).map((person) => person.value);

describe("availablePeople", () => {
  it("quem já está no mandato sai da lista", () => {
    expect(names("2025–2027")).toEqual(["rui"]);
    expect(names(" 2025–2027 ")).toEqual(["rui"]);
  });

  it("noutro mandato, a pessoa pode voltar a ser escolhida", () => {
    expect(names("2027–2029")).toEqual(["ana", "rui"]);
  });

  it("ao editar, a pessoa da própria linha continua disponível", () => {
    expect(names("2025–2027", "m1")).toEqual(["ana", "rui"]);
  });
});
