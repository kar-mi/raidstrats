import type { Point } from '../../types';

/**
 * An N×N square grid spanning -HALF..HALF on both axes, inside a square arena whose wall is WALL_CELLS cells further out.
 * Cells are named like "B3": column letter west→east, row number north→south.
 */
export class Grid {
  static readonly HALF = 84;
  static readonly WALL_CELLS = 2;

  readonly cellSize: number;
  /** Half-width of the arena wall around the grid. */
  readonly wall: number;

  constructor(readonly size: number) {
    this.cellSize = (Grid.HALF * 2) / size;
    this.wall = Grid.HALF + this.cellSize * Grid.WALL_CELLS;
  }

  cellCenter(cell: string): Point | null {
    const m = /^([A-Z])([1-9][0-9]?)$/.exec(cell);
    if (!m) return null;
    const col = m[1].charCodeAt(0) - 65;
    const row = Number(m[2]) - 1;
    if (col >= this.size || row >= this.size) return null;
    return { x: -Grid.HALF + this.cellSize * (col + 0.5), y: -Grid.HALF + this.cellSize * (row + 0.5) };
  }

  /** Positions of the inner grid lines, shared by both axes. */
  innerLines(): number[] {
    return Array.from({ length: this.size - 1 }, (_, i) => -Grid.HALF + this.cellSize * (i + 1));
  }
}
