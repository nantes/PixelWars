export type PieceType = 'I' | 'O' | 'T' | 'L' | 'J' | 'S' | 'Z';
export type Cell = '.' | PieceType;
export type Rotation = 0 | 90 | 180 | 270;

export const COLORS: Record<PieceType, string> = {
  I: '#38bdf8',
  O: '#facc15',
  T: '#c084fc',
  L: '#fb923c',
  J: '#60a5fa',
  S: '#4ade80',
  Z: '#f87171',
};

const SHAPES: Record<PieceType, [number, number][]> = {
  I: [[0, 0], [1, 0], [2, 0], [3, 0]],
  O: [[0, 0], [1, 0], [0, 1], [1, 1]],
  T: [[0, 0], [1, 0], [2, 0], [1, 1]],
  L: [[0, 0], [0, 1], [0, 2], [1, 2]],
  J: [[1, 0], [1, 1], [1, 2], [0, 2]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
};

export function rotatedCells(type: PieceType, rotation: Rotation): [number, number][] {
  const pts = SHAPES[type].map(([x, y]): [number, number] => {
    if (rotation === 90) return [-y, x];
    if (rotation === 180) return [-x, -y];
    if (rotation === 270) return [y, -x];
    return [x, y];
  });
  const minX = Math.min(...pts.map(p => p[0]));
  const minY = Math.min(...pts.map(p => p[1]));
  return pts.map(([x, y]) => [x - minX, y - minY]);
}

export class HangarGrid {
  readonly grid: Cell[][];
  usedPc = 0;

  constructor(
    public readonly width = 8,
    public readonly height = 8,
    public readonly maxPc = 24
  ) {
    this.grid = Array.from({ length: height }, () => Array<Cell>(width).fill('.'));
  }

  canPlace(type: PieceType, rotation: Rotation, ax: number, ay: number): boolean {
    if (this.usedPc + 4 > this.maxPc) return false;
    for (const [dx, dy] of rotatedCells(type, rotation)) {
      const x = ax + dx;
      const y = ay + dy;
      if (x < 0 || y < 0 || x >= this.width || y >= this.height) return false;
      if (this.grid[y][x] !== '.') return false;
    }
    return true;
  }

  place(type: PieceType, rotation: Rotation, ax: number, ay: number): boolean {
    if (!this.canPlace(type, rotation, ax, ay)) return false;
    for (const [dx, dy] of rotatedCells(type, rotation)) {
      this.grid[ay + dy][ax + dx] = type;
    }
    this.usedPc += 4;
    return true;
  }

  clear(): void {
    for (const row of this.grid) row.fill('.');
    this.usedPc = 0;
  }

  toCode(): string {
    return this.grid.map(r => r.join('')).join('|');
  }
}
