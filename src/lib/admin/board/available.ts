type Option = { value: string; label: string };

/** Lugar já ocupado na direção: quem, em que mandato e em que linha. */
export type BoardSeat = { memberId: string; personId: string; term: string };

/**
 * Pessoas que ainda se podem escolher para um mandato: quem já lá está sai da
 * lista, mas pode ser escolhido noutro mandato. Ao editar um membro, a pessoa
 * dessa linha continua disponível.
 */
export function availablePeople(
  people: Option[],
  seats: BoardSeat[],
  term: string,
  memberId: string | null,
): Option[] {
  const taken = new Set(
    seats
      .filter((seat) => seat.term === term.trim() && seat.memberId !== memberId)
      .map((seat) => seat.personId),
  );
  return people.filter((person) => !taken.has(person.value));
}
