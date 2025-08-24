import { describe, it, expect } from 'vitest';
import { simulateMatch } from '../../src/services/match.js';
import { BuildState } from '../../src/derive/state.js';

// A helper to create mock BuildState objects for testing
const createMockState = (hp: number, speed: number, rof: number, damage: number, score: number): BuildState => ({
  name: 'Mock Ship',
  score,
  rarity: 'Común',
  modules: { weapons: [], defense: [], mobility: [], sensors: [] },
  stats: { hp, speed, turnRate: 1, rof, damage, spread: 0, cooldowns: {} }
});

describe('services/match', () => {
  it('should declare the ship with the higher combat score as the winner', () => {
    // score = hp*0.6 + speed*20 + rof*25 + damage*30
    const stateA = createMockState(100, 1.2, 1.3, 1.1, 80); // 60 + 24 + 32.5 + 33 = 149.5
    const stateB = createMockState(120, 1.0, 1.0, 1.0, 70); // 72 + 20 + 25 + 30 = 147
    const result = simulateMatch(stateA, stateB, 'test-seed-1');
    expect(result.winner).toBe('A');
  });

  it('should declare a draw if combat scores are equal', () => {
    const stateA = createMockState(100, 1, 1, 1, 80); // 60 + 20 + 25 + 30 = 135
    const stateB = createMockState(100, 1, 1, 1, 80); // 60 + 20 + 25 + 30 = 135
    const result = simulateMatch(stateA, stateB, 'test-seed-2');
    expect(result.winner).toBe('draw');
  });

  it('should be deterministic for the same inputs', () => {
    const stateA = createMockState(100, 1, 1, 1, 80);
    const stateB = createMockState(120, 1, 1, 1, 90);
    const result1 = simulateMatch(stateA, stateB, 'test-seed-3');
    const result2 = simulateMatch(stateA, stateB, 'test-seed-3');
    expect(result1.winner).toBe('B');
    expect(result2.winner).toBe(result1.winner);
    expect(result2.log).toEqual(result1.log);
  });
});
