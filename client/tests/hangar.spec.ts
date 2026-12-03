import { describe, it, expect } from 'vitest';
import { HangarGrid, rotatedCells } from '../src/hangar';

describe('client/hangar', () => {
  it('places valid tetrominoes on grid and blocks overlaps or budget overflow', () => {
    const h = new HangarGrid(6, 6, 8);
    expect(h.place('O', 0, 1, 1)).toBe(true);
    expect(h.usedPc).toBe(4);
    // Overlapping cell
    expect(h.place('T', 0, 1, 1)).toBe(false);
    // Second valid piece reaches maxPc = 8
    expect(h.place('I', 90, 4, 1)).toBe(true);
    expect(h.usedPc).toBe(8);
    // Exceeds budget
    expect(h.place('O', 0, 0, 4)).toBe(false);
  });

  it('serializes row-major layout string compatible with server parseLayout', () => {
    const h = new HangarGrid(4, 4, 8);
    h.place('O', 0, 1, 1);
    expect(h.toCode()).toBe('....|.OO.|.OO.|....');
    expect(rotatedCells('T', 180)).toHaveLength(4);
  });
});
