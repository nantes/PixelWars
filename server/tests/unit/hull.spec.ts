import { describe, it, expect } from 'vitest';
import { assembleGrid, computeHullPhysics, rotateOffsets } from '../../src/derive/hull.js';
import { parseLayout } from '../../src/derive/state.js';

describe('derive/hull', () => {
  it('rotates L piece through all 4 orientations preserving 4 cells', () => {
    for (const rot of [0, 90, 180, 270] as const) {
      const cells = rotateOffsets('L', rot);
      expect(cells).toHaveLength(4);
      expect(Math.min(...cells.map(c => c[0]))).toBe(0);
      expect(Math.min(...cells.map(c => c[1]))).toBe(0);
    }
  });

  it('assembles non-overlapping tetromino pieces and enforces PC budget', () => {
    const grid = assembleGrid(6, 6, [
      { id: 'p1', type: 'O', rotation: 0, anchorX: 2, anchorY: 2 },
      { id: 'p2', type: 'I', rotation: 90, anchorX: 1, anchorY: 1 },
    ], 12);
    expect(grid[2][2]).toBe('O');
    expect(grid[1][1]).toBe('I');

    expect(() =>
      assembleGrid(6, 6, [
        { id: 'p1', type: 'O', rotation: 0, anchorX: 2, anchorY: 2 },
        { id: 'p2', type: 'T', rotation: 0, anchorX: 2, anchorY: 2 },
      ])
    ).toThrow(/overlaps/);

    expect(() =>
      assembleGrid(6, 6, [
        { id: 'p1', type: 'O', rotation: 0, anchorX: 0, anchorY: 0 },
        { id: 'p2', type: 'O', rotation: 0, anchorX: 2, anchorY: 0 },
      ], 4)
    ).toThrow(/limit exceeded/);
  });

  it('detects severed blocks and shifts center of mass / inertia after hull fracture', () => {
    const intact = parseLayout({
      width: 5,
      height: 5,
      code: '..I..|..I..|OOIOO|.....|.....',
    });
    const before = computeHullPhysics(intact, { x: 2, y: 2 });
    expect(before.connectedCells).toBe(7);
    expect(before.severedCells).toHaveLength(0);

    // Destroy cell (3,2), severing the right wing (4,2)
    intact[2][3] = '.';
    const after = computeHullPhysics(intact, { x: 2, y: 2 });
    expect(after.connectedCells).toBe(5);
    expect(after.severedCells).toEqual([{ x: 4, y: 2, cell: 'O' }]);
    expect(after.centerOfMass.x).toBeLessThan(before.centerOfMass.x);
    expect(after.momentOfInertia).toBeLessThan(before.momentOfInertia);
  });
});
