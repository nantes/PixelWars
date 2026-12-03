// src/derive/hull.ts
import { Cell } from './state.js';

export type PieceType = Exclude<Cell, '.'>;
export type Rotation = 0 | 90 | 180 | 270;

export interface PlacedPiece {
  id: string;
  type: PieceType;
  rotation: Rotation;
  anchorX: number;
  anchorY: number;
}

export interface HullPhysics {
  mass: number;
  centerOfMass: { x: number; y: number };
  momentOfInertia: number;
  connectedCells: number;
  severedCells: { x: number; y: number; cell: PieceType }[];
}

const BASE_SHAPES: Record<PieceType, [number, number][]> = {
  I: [[0, 0], [1, 0], [2, 0], [3, 0]],
  O: [[0, 0], [1, 0], [0, 1], [1, 1]],
  T: [[0, 0], [1, 0], [2, 0], [1, 1]],
  L: [[0, 0], [0, 1], [0, 2], [1, 2]],
  J: [[1, 0], [1, 1], [1, 2], [0, 2]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
};

export const PIECE_MASS: Record<PieceType, number> = {
  O: 1.5, // heavy armor block
  I: 1.0, // laser rail
  T: 0.9, // sensor array
  L: 1.1, // side cannon
  J: 1.1, // side cannon
  S: 0.8, // thruster / mine rack
  Z: 0.8, // thruster / mine rack
};

export const PIECE_COST: Record<PieceType, number> = {
  I: 4,
  O: 4,
  T: 4,
  L: 4,
  J: 4,
  S: 4,
  Z: 4,
};

export function rotateOffsets(type: PieceType, rotation: Rotation): [number, number][] {
  const pts = BASE_SHAPES[type].map(([x, y]): [number, number] => {
    switch (rotation) {
      case 0: return [x, y];
      case 90: return [-y, x];
      case 180: return [-x, -y];
      case 270: return [y, -x];
    }
  });
  const minX = Math.min(...pts.map(p => p[0]));
  const minY = Math.min(...pts.map(p => p[1]));
  return pts.map(([x, y]) => [x - minX, y - minY]);
}

export function assembleGrid(
  width: number,
  height: number,
  pieces: PlacedPiece[],
  pcLimit = 24
): Cell[][] {
  const grid: Cell[][] = Array.from({ length: height }, () => Array<Cell>(width).fill('.'));
  let cost = 0;

  for (const p of pieces) {
    cost += PIECE_COST[p.type];
    if (cost > pcLimit) {
      throw new Error(`Construction Point limit exceeded (${cost} > ${pcLimit})`);
    }
    for (const [dx, dy] of rotateOffsets(p.type, p.rotation)) {
      const gx = p.anchorX + dx;
      const gy = p.anchorY + dy;
      if (gx < 0 || gy < 0 || gx >= width || gy >= height) {
        throw new Error(`Piece ${p.id} (${p.type}) out of grid bounds at (${gx}, ${gy})`);
      }
      if (grid[gy][gx] !== '.') {
        throw new Error(`Piece ${p.id} (${p.type}) overlaps existing cell at (${gx}, ${gy})`);
      }
      grid[gy][gx] = p.type;
    }
  }
  return grid;
}

/**
 * Computes 2D rigid-body mass properties and structural connectivity relative to `core`.
 * Cells not orthogonally connected to `core` are reported in `severedCells` so future
 * real-time combat physics can detach broken fragments into drifting debris.
 */
export function computeHullPhysics(
  layout: Cell[][],
  core: { x: number; y: number }
): HullPhysics {
  const h = layout.length;
  const w = layout[0]?.length ?? 0;
  const attached = new Set<string>();

  if (
    core.y >= 0 &&
    core.y < h &&
    core.x >= 0 &&
    core.x < w &&
    layout[core.y][core.x] !== '.'
  ) {
    const queue: [number, number][] = [[core.x, core.y]];
    attached.add(`${core.x},${core.y}`);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
    while (queue.length > 0) {
      const [cx, cy] = queue.shift()!;
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        const key = `${nx},${ny}`;
        if (
          nx >= 0 &&
          ny >= 0 &&
          nx < w &&
          ny < h &&
          layout[ny][nx] !== '.' &&
          !attached.has(key)
        ) {
          attached.add(key);
          queue.push([nx, ny]);
        }
      }
    }
  }

  let mass = 0;
  let wx = 0;
  let wy = 0;
  let connectedCells = 0;
  const severedCells: { x: number; y: number; cell: PieceType }[] = [];
  const attachedList: { x: number; y: number; m: number }[] = [];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = layout[y][x];
      if (c === '.') continue;
      if (attached.has(`${x},${y}`)) {
        const m = PIECE_MASS[c];
        mass += m;
        wx += (x + 0.5) * m;
        wy += (y + 0.5) * m;
        connectedCells++;
        attachedList.push({ x: x + 0.5, y: y + 0.5, m });
      } else {
        severedCells.push({ x, y, cell: c });
      }
    }
  }

  const centerOfMass =
    mass > 0 ? { x: wx / mass, y: wy / mass } : { x: core.x + 0.5, y: core.y + 0.5 };

  // Parallel axis theorem: each 1x1 block has I_box = m * (1^2 + 1^2) / 12 = m / 6
  let momentOfInertia = 0;
  for (const cell of attachedList) {
    const dx = cell.x - centerOfMass.x;
    const dy = cell.y - centerOfMass.y;
    momentOfInertia += cell.m / 6 + cell.m * (dx * dx + dy * dy);
  }

  return {
    mass,
    centerOfMass,
    momentOfInertia,
    connectedCells,
    severedCells,
  };
}
