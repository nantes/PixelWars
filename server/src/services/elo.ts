export interface EloPlayer {
  league: 'Bronce' | 'Plata' | 'Oro' | 'Diamante';
  elo: number;
}

export interface EloUpdate {
  newEloA: number;
  newEloB: number;
  deltaA: number;
  deltaB: number;
}

const BASE_K = 25;

export function calculateElo(playerA: EloPlayer, playerB: EloPlayer, winner: 'A' | 'B'): EloUpdate {
  // Placeholder logic, to be refined with league caps and anti-exploit rules.
  const eloA = playerA.elo;
  const eloB = playerB.elo;

  const expectedA = 1 / (1 + Math.pow(10, (eloB - eloA) / 400));
  const expectedB = 1 / (1 + Math.pow(10, (eloA - eloB) / 400));

  const scoreA = winner === 'A' ? 1 : 0;
  const scoreB = winner === 'B' ? 1 : 0;

  const deltaA = Math.round(BASE_K * (scoreA - expectedA));
  const deltaB = Math.round(BASE_K * (scoreB - expectedB));

  return {
    newEloA: eloA + deltaA,
    newEloB: eloB + deltaB,
    deltaA,
    deltaB,
  };
}
