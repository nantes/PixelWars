// tests/unit/state.spec.ts
import { describe, it, expect } from 'vitest';
import { parseLayout, computeMetrics, deriveBuildState } from '../../src/derive/state.js';

describe('derive/state', () => {
  it('parseLayout should parse 5x5 layout with pipes', () => {
    const layout = parseLayout({width:5,height:5,code:'..I..|..I..|..I..|..I..|..T..'});
    expect(layout.length).toBe(5);
    expect(layout[0].length).toBe(5);
    expect(layout[0][2]).toBe('I');
    expect(layout[4][2]).toBe('T');
  });

  it('computeMetrics should count pieces and symmetry', () => {
    const layout = parseLayout({width:5,height:5,code:'OO...|OO...|..T..|.....|.....'});
    const m = computeMetrics(layout);
    expect(m.counts.O).toBeGreaterThanOrEqual(4);
    expect(m.counts.T).toBeGreaterThanOrEqual(1);
    expect(m.compacity).toBeGreaterThan(0);
  });

  it('deriveBuildState activates Laser with >=3 I', () => {
    const layout = parseLayout({width:5,height:5,code:'..I..|..I..|..I..|..I..|.....'});
    const state = deriveBuildState(layout);
    expect(state.modules.weapons).toContain('Laser1');
    expect(state.stats.rof).toBeGreaterThan(1.0);
  });
});
