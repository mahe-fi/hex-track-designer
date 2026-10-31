import type { Point } from '../../geometry/pose';

/** A spatial hash of points in square cells of `size` mm, for fast "is any point closer than d" checks (d ≤ size). */
export class PointGrid {
  private cells = new Map<string, Point[]>();
  private readonly size: number;

  constructor(points: Point[], size: number) {
    this.size = size;
    for (const p of points) {
      const k = `${Math.floor(p.x / size)},${Math.floor(p.y / size)}`;
      const c = this.cells.get(k);
      if (c) c.push(p);
      else this.cells.set(k, [p]);
    }
  }

  /** True if any of `points` is closer than `d` mm to a point in the grid. */
  anyCloser(points: Point[], d: number): boolean {
    for (const p of points) {
      const cx = Math.floor(p.x / this.size);
      const cy = Math.floor(p.y / this.size);
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          for (const q of this.cells.get(`${cx + i},${cy + j}`) ?? []) if (Math.hypot(p.x - q.x, p.y - q.y) < d) return true;
        }
      }
    }
    return false;
  }
}
