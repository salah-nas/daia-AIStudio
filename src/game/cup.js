// The cup reuses a complete local AI match in every round.
export const stages = ['medium', 'hard', 'expert'];

export function cupResult(round, winner) {
  if (!Number.isInteger(round) || !stages[round] || ![1,2].includes(winner)) throw new RangeError("Ronda o resultado inválido");
  const champion = winner === 1 && round === stages.length-1;
  return {
    champion,
    next: winner === 1 && !champion ? round+1 : 0,
    title: champion ? "¡Campeón del Duelo Maestro!" : winner === 1 ? "¡Ronda superada!" : "Fin del torneo"
  };
}
