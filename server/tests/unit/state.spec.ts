import { describe, it, expect } from 'vitest';
import { parseLayout, computeMetrics, deriveBuildState } from '../../src/derive/state.js';

describe('derive/state › parseLayout', () => {
  it('should parse 5x5 layout with pipes', () => {
    const layout = parseLayout({width:5,height:5,code:'..I..|..I..|..I..|..I..|..T..'});
    expect(layout.length).toBe(5);
    expect(layout[0].length).toBe(5);
    expect(layout[0][2]).toBe('I');
    expect(layout[4][2]).toBe('T');
  });

  it('should parse 5x5 layout without pipes', () => {
    const layout = parseLayout({width: 5, height: 5, code: '..I....I....I....I....T..'});
    expect(layout.length).toBe(5);
    expect(layout[0].length).toBe(5);
    expect(layout[0][2]).toBe('I');
    expect(layout[4][2]).toBe('T');
  });

  it('should handle invalid characters by treating them as empty', () => {
    const layout = parseLayout({width: 3, height: 1, code: 'A.B'});
    expect(layout[0][0]).toBe('.');
    expect(layout[0][1]).toBe('.');
    expect(layout[0][2]).toBe('.');
  });

  it('should throw on invalid height', () => {
    expect(() => parseLayout({width:5,height:5,code:'..I..'})).toThrow();
  });
});

describe('derive/state › computeMetrics', () => {
  it('should correctly count pieces', () => {
    const layout = parseLayout({width:5,height:5,code:'OO...|OO...|..T..|..L..|..J..'});
    const m = computeMetrics(layout);
    expect(m.counts.O).toBe(4);
    expect(m.counts.T).toBe(1);
    expect(m.counts.L).toBe(1);
    expect(m.counts.J).toBe(1);
    expect(m.totalCells).toBe(7);
  });

  it('should calculate perfect horizontal symmetry', () => {
    const layout = parseLayout({width:5,height:5,code:'T...T|O...O|..I..|O...O|T...T'});
    const m = computeMetrics(layout);
    expect(m.symmetryH).toBe(1);
  });

  it('should calculate perfect vertical symmetry', () => {
    const layout = parseLayout({width:5,height:5,code:'O.T.O|.....|I.I.I|.....|O.T.O'});
    const m = computeMetrics(layout);
    expect(m.symmetryV).toBe(1);
  });

  it('should calculate asymmetry', () => {
    const layout = parseLayout({width:5,height:5,code:'JJ...|...SS|.....|...ZZ|LL...'});
    const m = computeMetrics(layout);
    expect(m.symmetryH).toBeLessThan(0.5);
    expect(m.symmetryV).toBeLessThan(0.5);
  });

  it('should calculate forwardBias correctly', () => {
    // Ship concentrated at the top (forward)
    const forwardLayout = parseLayout({width:5,height:5,code:'OOOOO|OOOOO|.....|.....|.....'});
    const mForward = computeMetrics(forwardLayout);
    expect(mForward.forwardBias).toBeGreaterThan(0.5);

    // Ship concentrated at the bottom (rear)
    const rearLayout = parseLayout({width:5,height:5,code:'.....|.....|.....|OOOOO|OOOOO'});
    const mRear = computeMetrics(rearLayout);
    expect(mRear.forwardBias).toBeLessThan(-0.5);
  });
});

describe('derive/state › deriveBuildState', () => {
  it('should activate Laser weapon module for >= 3 "I" pieces', () => {
    const layout = parseLayout({width:5,height:5,code:'..I..|..I..|..I..|.....|.....'});
    const state = deriveBuildState(layout);
    expect(state.modules.weapons).toContain('Laser1');
    expect(state.stats.rof).toBe(1.3); // 0.2 for >=2, 0.1 for >=3
  });

  it('should activate BubbleShield defense module for >= 3 "O" pieces', () => {
    const layout = parseLayout({width:5,height:5,code:'OO...|O....|.....|.....|.....'});
    const state = deriveBuildState(layout);
    expect(state.modules.defense).toContain('BubbleShield');
    expect(state.stats.cooldowns['Shield']).toBe(10);
    expect(state.stats.hp).toBe(120); // 100 base + 20 for >=2
  });

  it('should activate Dash mobility module for high elongation', () => {
    const layout = parseLayout({width:5,height:1,code:'IIIII'});
    const state = deriveBuildState(parseLayout({width:5,height:1,code:'IIIII'}));
    const metrics = computeMetrics(parseLayout({width:5,height:1,code:'IIIII'}));
    expect(metrics.elongation).toBeGreaterThan(1.5);
    expect(state.modules.mobility).toContain('Dash');
    expect(state.stats.cooldowns['Dash']).toBe(3);
  });

  it('should activate Autotrack sensor module for symmetrical "T" pieces', () => {
    const layout = parseLayout({width:5,height:5,code:'..T..|.....|..T..|.....|..T..'});
    const state = deriveBuildState(layout);
    expect(state.modules.sensors).toContain('Autotrack');
  });

  it('should generate a Raro rarity for a medium score', () => {
    const layout = parseLayout({width:5,height:5,code:'OO.OO|O.T.O|..I..|.....|.....'});
    const state = deriveBuildState(layout);
    expect(state.rarity).toBe('Raro');
    expect(state.score).toBeGreaterThanOrEqual(30);
    expect(state.score).toBeLessThan(55);
  });
});
