// tests/e2e/e2e.spec.ts
import { describe, it, expect } from 'vitest';
import app, { headlessBattle } from '../../src/api/app.js';
import { parseLayout, deriveBuildState } from '../../src/derive/state.js';

describe('E2E headless simulation', () => {
  it('simulates a 3-round match with fixed seeds', async () => {
    const A = parseLayout({width:5,height:5,code:'..I..|..I..|..I..|..I..|..T..'});
    const B = parseLayout({width:5,height:5,code:'OO...|OO...|..T..|.....|.....'});
    const SA = deriveBuildState(A);
    const SB = deriveBuildState(B);

    const r1 = headlessBattle(SA, SB);
    const r2 = headlessBattle(SA, SB);
    const r3 = headlessBattle(SA, SB);

    // Deterministic for now
    expect(['A','B','draw']).toContain(r1.winner);
    expect(r2.winner).toBe(r1.winner);
    expect(r3.winner).toBe(r1.winner);
  });
});
