import { describe, expect, it } from 'vitest';
import { insideDistance } from './hexFit';
import { addPieces, pieceCount } from './pieces';
import { PointGrid } from './pointGrid';
import { nearestRun, nearRuns, runTable } from './runs';
import { mirrorPort, rotPort, tileKey } from './tileKey';

describe('piece counts', () => {
  it('adds counts code by code', () => {
    expect(addPieces({ a: 1, b: 2 }, { b: 1, c: 4 }, {})).toEqual({ a: 1, b: 3, c: 4 });
    expect(pieceCount({ a: 1, b: 3 })).toBe(4);
    expect(pieceCount({})).toBe(0);
  });
});

describe('straight runs', () => {
  // Made-up straights of 3 and 5 mm. By hand: 1, 2, 4 and 7 can't be built; 10 = 2 × 5; 12 = 4 × 3 (12 − 5 = 7 and
  // 12 − 10 = 2 can't be built).
  const table = runTable([{ code: 'a', length: 3 }, { code: 'b', length: 5 }], 12, 1);
  const run = (l: number) => table.find((r) => r.length === l)?.pieces;

  it('builds every reachable length from the fewest pieces, and nothing else', () => {
    expect(table.map((r) => r.length)).toEqual([0, 3, 5, 6, 8, 9, 10, 11, 12]);
    expect(run(0)).toEqual({});
    expect(run(10)).toEqual({ b: 2 });
    expect(run(11)).toEqual({ a: 2, b: 1 });
    expect(run(12)).toEqual({ a: 4 });
  });

  it('counts in fractions of a millimetre', () => {
    const fine = runTable([{ code: 'x', length: 2.5 }], 5, 2);
    expect(fine.map((r) => r.length)).toEqual([0, 2.5, 5]);
  });

  it('finds the buildable lengths around a wanted one', () => {
    expect(nearRuns(table, 7).map((r) => r.length)).toEqual([6, 8]);
    expect(nearRuns(table, 9).map((r) => r.length)).toEqual([9]);
    expect(nearRuns(table, -4).map((r) => r.length)).toEqual([0]);
    expect(nearestRun(table, 7.4).length).toBe(8);
    expect(nearestRun(table, 6.6).length).toBe(6);
  });
});

describe('distance to the hex edge', () => {
  // A 200 mm hex: apothem 100 mm, corners 200 / √3 = 115.47 mm out at 30°, i.e. at (100, 57.735).
  const grid = { acrossFlats: 200, laneSpacing: 25, maxOffset: 1, snapTolerance: 1 };

  it('is the apothem at the centre, zero on the edge and negative outside', () => {
    expect(insideDistance(grid, { x: 0, y: 0 })).toBeCloseTo(100, 6);
    expect(insideDistance(grid, { x: 100, y: 0 })).toBeCloseTo(0, 6);
    expect(insideDistance(grid, { x: 100, y: 57.735 })).toBeCloseTo(0, 3);
    expect(insideDistance(grid, { x: -110, y: 0 })).toBeCloseTo(-10, 6);
    expect(insideDistance(grid, { x: 0, y: 90 })).toBeCloseTo(100 - 90 * Math.cos(Math.PI / 6), 6);
  });
});

describe('point grid', () => {
  it('finds a point closer than the distance, across cell borders, and nothing farther', () => {
    const grid = new PointGrid([{ x: 9, y: 9 }], 10);
    expect(grid.anyCloser([{ x: 11, y: 11 }], 3)).toBe(true); // 2.83 mm away, in the next cell
    expect(grid.anyCloser([{ x: 13, y: 9 }], 3)).toBe(false); // 4 mm away
    expect(grid.anyCloser([], 3)).toBe(false);
  });
});

describe('tile keys', () => {
  const mirrorKind = (k: string) => (k.endsWith(' L') ? k.replace(/ L$/, ' R') : k.replace(/ R$/, ' L'));
  // A turnout from W (edge 3) to E (edge 0) and, diverging, to E one lane over.
  const turnout = [{ kind: 'turnout L', ports: [{ edge: 3, offset: 0 }, { edge: 0, offset: 0 }, { edge: 0, offset: -1 }] }] as const;
  const turned = (r: number) => turnout.map((i) => ({ kind: i.kind, ports: i.ports.map((p) => rotPort(p, r)) }));
  const mirrored = turnout.map((i) => ({ kind: mirrorKind(i.kind), ports: i.ports.map(mirrorPort) }));

  it('turns and mirrors ports by edge number', () => {
    expect(rotPort({ edge: 5, offset: 1 }, 2)).toEqual({ edge: 1, offset: 1 });
    expect(rotPort({ edge: 0, offset: 1 }, -1)).toEqual({ edge: 5, offset: 1 });
    expect(mirrorPort({ edge: 1, offset: 1 })).toEqual({ edge: 5, offset: -1 });
    expect(mirrorPort({ edge: 3, offset: 0 })).toEqual({ edge: 3, offset: 0 });
  });

  it('gives a tile the same key in all six rotations', () => {
    const key = tileKey(turnout.map((i) => ({ ...i, ports: [...i.ports] })), mirrorKind).key;
    for (let r = 1; r < 6; r++) expect(tileKey(turned(r), mirrorKind).key).toBe(key);
  });

  it("names a tile's mirror image, and the mirror image's mirror is the tile", () => {
    const own = tileKey(turnout.map((i) => ({ ...i, ports: [...i.ports] })), mirrorKind);
    const other = tileKey(mirrored, mirrorKind);
    expect(other.key).toBe(own.mirrorKey);
    expect(other.mirrorKey).toBe(own.key);
    expect(own.key).not.toBe(own.mirrorKey);
  });
});
