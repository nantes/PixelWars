import { BuildState } from '../derive/state';

export interface MatchResult {
  winner: 'A' | 'B' | 'draw';
  log: {
    scoreA: number;
    scoreB: number;
    winner: 'A' | 'B' | 'draw';
    timestamp: string;
  };
}

/**
 * Simulates a deterministic battle between two ships.
 * The outcome depends only on the build states.
 * NOTE: The 'seed' parameter is not used in this simple simulation,
 * but is kept for future, more complex simulations.
 *
 * @param stateA BuildState of ship A
 * @param stateB BuildState of ship B
 * @param seed A random seed for deterministic simulation
 * @returns The match result
 */
export function simulateMatch(stateA: BuildState, stateB: BuildState, seed: string): MatchResult {
  // Minimalistic deterministic battle: score is a weighted sum of key stats.
  const scoreA = stateA.stats.hp * 0.6 + stateA.stats.speed * 20 + stateA.stats.rof * 25 + stateA.stats.damage * 30 + stateA.modules.defense.length * 10 + stateA.modules.weapons.length * 5;
  const scoreB = stateB.stats.hp * 0.6 + stateB.stats.speed * 20 + stateB.stats.rof * 25 + stateB.stats.damage * 30 + stateB.modules.defense.length * 10 + stateB.modules.weapons.length * 5;

  const winner: 'A' | 'B' | 'draw' = scoreA === scoreB ? 'draw' : (scoreA > scoreB ? 'A' : 'B');

  const log = { scoreA, scoreB, winner, timestamp: new Date().toISOString() };

  return {
    winner,
    log,
  };
}
