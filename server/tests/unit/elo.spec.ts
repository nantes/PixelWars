import { describe, it, expect } from 'vitest';
import { calculateElo, EloPlayer } from '../../src/services/elo.js';

describe('services/elo', () => {
  const playerA: EloPlayer = { elo: 1200, league: 'Plata' };
  const playerB: EloPlayer = { elo: 1000, league: 'Bronce' };

  it('should correctly update ELO when higher-rated player wins', () => {
    const { newEloA, newEloB, deltaA, deltaB } = calculateElo(playerA, playerB, 'A');
    expect(newEloA).toBeGreaterThan(playerA.elo);
    expect(newEloB).toBeLessThan(playerB.elo);
    expect(deltaA).toBe(6);
    expect(deltaB).toBe(-6);
  });

  it('should correctly update ELO when lower-rated player wins (upset)', () => {
    const { newEloA, newEloB, deltaA, deltaB } = calculateElo(playerA, playerB, 'B');
    expect(newEloB).toBeGreaterThan(playerB.elo);
    expect(newEloA).toBeLessThan(playerA.elo);
    expect(deltaA).toBe(-19);
    expect(deltaB).toBe(19);
  });

  it('should handle matches between players with same ELO', () => {
    const playerC: EloPlayer = { elo: 1000, league: 'Bronce' };
    const { newEloA, newEloB, deltaA, deltaB } = calculateElo(playerB, playerC, 'B');
    expect(newEloB).toBe(1013);
    expect(newEloA).toBe(988);
    expect(deltaA).toBe(-12);
    expect(deltaB).toBe(13);
  });
});
