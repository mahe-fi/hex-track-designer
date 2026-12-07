import { describe, expect, it } from 'vitest';
import researchData from '../../../docs/research/eishindo/stock-tile-variants.md?raw';
import { portKey, rotatePort, type Port } from '../../geometry/ports';
import { tileTab, trackCount } from '../../catalog/palette';
import { tileMinRadius } from '../../catalog/radius';
import { tileAssembly, tilePorts, tileTracks, tileType } from '../../catalog/tiles';
import { appSystem } from '../../testing/appSystems';
import { EISHINDO_T } from '../../testing/systems';

const system = appSystem(EISHINDO_T);

const EDGES = { E: 0, SE: 1, SW: 2, W: 3, NW: 4, NE: 5 } as const;

/** Ports in the research's notation, e.g. "W−1 E+1 NE0" (edge, then the offset counted clockwise along it). */
function research(ports: string): Port[] {
  return ports.split(' ').map((p) => {
    const [, edge, sign, n] = /^([A-Z]+)([+−]?)(\d)$/.exec(p)!;
    return { edge: EDGES[edge as keyof typeof EDGES], offset: (sign === '−' ? -1 : 1) * Number(n) + 0 };
  });
}

const keys = (ports: Port[]) => ports.map(portKey).sort().join(' ');
/** Whether a tile, in some rotation, has exactly these ports. */
const hasPorts = (id: string, expected: Port[]) =>
  [0, 1, 2, 3, 4, 5].some((r) => keys(tilePorts(system, tileType(system, id)).map((p) => rotatePort(p, r))) === keys(expected));

// Each research tile's ports and pieces, read from the research data file (docs/research/eishindo, stock track).
const rows = new Map(
  [...researchData.matchAll(/^\| (T\d{3}) \| ([^|]+) \| ([^|]+) \|/gm)].map(([, id, tracks, pieces]) => [
    id,
    {
      ports: [...tracks.matchAll(/\b(NE|NW|SE|SW|E|W)[+−]?\d/g)].map((m) => m[0]).join(' '),
      pieces: Object.fromEntries([...pieces.matchAll(/(\d+)× ([^,\s]+)/g)].map(([, n, code]) => [code, Number(n)])),
    },
  ]),
);

/** The research tile a catalog tile was made from: its id, except the two plain straights, which have the usual names. */
const researchId = (id: string) => ({ straight: 'T002', 'straight-offset': 'T001' })[id] ?? id.toUpperCase();

/** A tile's pieces counted by code. */
function pieceCounts(id: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const p of tileAssembly(system, tileType(system, id)).pieces) counts[p.code] = (counts[p.code] ?? 0) + 1;
  return counts;
}

describe('tile catalog, T Hex Track 180', () => {
  // The catalog is the research's stock tiles, generated once from the research data and kept by hand: each track
  // matched to the primitive with its pieces and ends. Ids are the research's (t009 for T009).
  const tiles = system.tiles.filter((t) => t.id !== 'scenery').map((t) => [t.id, researchId(t.id)]);

  it.each(tiles)('%s has the ports of research tile %s', (id, rid) => {
    expect(hasPorts(id, research(rows.get(rid)!.ports))).toBe(true);
  });

  it.each(tiles)('%s has the pieces of research tile %s', (id, rid) => {
    expect(pieceCounts(id)).toEqual(rows.get(rid)!.pieces);
  });

  it('has every stock tile of the research, 264, each once, and a scenery tile', () => {
    expect(rows.size).toBe(264);
    const made = tiles.map(([, rid]) => rid);
    expect(new Set(made).size).toBe(made.length);
    expect(new Set(made)).toEqual(new Set(rows.keys()));
    expect(system.tiles).toHaveLength(265);
  });

  it('puts the 7 crossing tiles under Crossing, each with two tracks crossing', () => {
    for (const id of ['t258', 't259', 't260', 't261', 't262', 't263', 't264']) {
      expect(tileTab(system, tileType(system, id)), id).toBe('crossing');
    }
    expect(trackCount(system, tileType(system, 't259'))).toBe(2);
    expect(trackCount(system, tileType(system, 't264'))).toBe(4);
  });

  it('has no curve tighter than R120, and no flex track', () => {
    const radii = system.tiles.map((t) => tileMinRadius(system, t));
    expect(Math.min(...radii)).toBe(120);
    for (const t of system.tiles) for (const p of tileAssembly(system, t).pieces) expect(p.guide, t.id).toBeUndefined();
  });

  it('measures the straight as 180 mm, and the curve R157.5 as 157.5 · π/3 = 164.9 mm', () => {
    const [straight] = tileTracks(system, tileType(system, 'straight'))!;
    expect(straight.length).toBeCloseTo(180, 9);
    const [curve] = tileTracks(system, tileType(system, 't006'))!;
    expect(curve.length).toBeCloseTo(164.9, 1);
    expect(curve.minRadius).toBe(157.5);
  });
});
