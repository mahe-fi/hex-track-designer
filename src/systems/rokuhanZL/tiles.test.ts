import { describe, expect, it } from 'vitest';
import researchData from '../../../docs/research/rokuhan/option-a-tile-variants-3-lanes.md?raw';
import { portKey, rotatePort, type Port } from '../../geometry/ports';
import { tileMinRadius } from '../../catalog/radius';
import { tileAssembly, tilePorts, tileTracks, tileType } from '../../catalog/tiles';
import { appSystem } from '../../testing/appSystems';
import { ROKUHAN_Z_L } from '../../testing/systems';

const system = appSystem(ROKUHAN_Z_L);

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

// Each research tile's ports and pieces, read from the research data file (docs/research/rokuhan, option A).
const rows = new Map(
  [...researchData.matchAll(/^\| (ZA\d{3}) \| ([^|]+) \| ([^|]+) \|/gm)].map(([, id, tracks, pieces]) => [
    id,
    {
      ports: [...tracks.matchAll(/\b(NE|NW|SE|SW|E|W)[+−]?\d/g)].map((m) => m[0]).join(' '),
      pieces: Object.fromEntries([...pieces.matchAll(/(\d+)× ([^,\s]+)/g)].map(([, n, code]) => [code, Number(n)])),
    },
  ]),
);

/** A tile's pieces counted by code, the turnout's cut straight under the research's name for it, S110. */
function pieceCounts(id: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const p of tileAssembly(system, tileType(system, id)).pieces) {
    const code = p.code === 'S110C' ? 'S110' : p.code;
    counts[code] = (counts[code] ?? 0) + 1;
  }
  return counts;
}

describe('tile catalog, Rokuhan Z (L)', () => {
  // The catalog is the research's 54 three-lane tiles (milestone ZL.3, 2026-11-04), generated once from the research data
  // and kept by hand: each tile with the research tile it was made from.
  const tiles: [string, string][] = [
    ['straight', 'ZA002'],
    ['straight-offset', 'ZA001'],
    ['straight-double', 'ZA003'],
    ['straight-triple', 'ZA005'],
    ['straight-outer-lanes', 'ZA004'],
    ['curve-r195', 'ZA007'],
    ['curve-r220', 'ZA006'],
    ['curve-double', 'ZA010'],
    ['curve-opposite', 'ZA012'],
    ['curve-opposite-r220', 'ZA011'],
    ['curve-double-opposite', 'ZA013'],
    ['curve-straight-L', 'ZA008'],
    ['curve-straight-R', 'ZA009'],
    ['lane-curve-L', 'ZA017'],
    ['lane-curve-R', 'ZA016'],
    ['lane-curve-straight-L', 'ZA023'],
    ['lane-curve-straight-R', 'ZA022'],
    ['lane-curve-curve-L', 'ZA033'],
    ['lane-curve-curve-R', 'ZA032'],
    ['lane-curve-curve-r220-L', 'ZA031'],
    ['lane-curve-curve-r220-R', 'ZA030'],
    ['lane-curve-double-curve-L', 'ZA036'],
    ['lane-curve-double-curve-R', 'ZA035'],
    ['lane-curves-L', 'ZA029'],
    ['lane-curves-R', 'ZA028'],
    ['lane-curves-symmetric', 'ZA034'],
    ['s-track-L', 'ZA014'],
    ['s-track-R', 'ZA015'],
    ['s-track-double-L', 'ZA020'],
    ['s-track-double-R', 'ZA021'],
    ['s-track-straight-L', 'ZA018'],
    ['s-track-straight-R', 'ZA019'],
    ['s-track-curve-L', 'ZA026'],
    ['s-track-curve-R', 'ZA027'],
    ['lane-curve-s-track-L', 'ZA025'],
    ['lane-curve-s-track-R', 'ZA024'],
    ['turnout-L', 'ZA037'],
    ['turnout-R', 'ZA038'],
    ['turnout-outer-L', 'ZA039'],
    ['turnout-outer-R', 'ZA040'],
    ['turnout-parallel-L', 'ZA043'],
    ['turnout-parallel-R', 'ZA044'],
    ['turnout-outer-straight-L', 'ZA041'],
    ['turnout-outer-straight-R', 'ZA042'],
    ['turnout-curve-L', 'ZA051'],
    ['turnout-curve-R', 'ZA052'],
    ['turnout-lane-curve-L', 'ZA050'],
    ['turnout-lane-curve-R', 'ZA049'],
    ['turnouts-facing-L', 'ZA047'],
    ['turnouts-facing-R', 'ZA048'],
    ['turnout-s-track-L', 'ZA045'],
    ['turnout-s-track-R', 'ZA046'],
    ['double-crossover', 'ZA053'],
    ['double-crossover-straight', 'ZA054'],
  ];

  it.each(tiles)('%s has the ports of research tile %s', (id, researchId) => {
    expect(hasPorts(id, research(rows.get(researchId)!.ports))).toBe(true);
  });

  it.each(tiles)('%s has the pieces of research tile %s', (id, researchId) => {
    expect(pieceCounts(id)).toEqual(rows.get(researchId)!.pieces);
  });

  it('has every tile of the research, 54, each once, and a scenery tile', () => {
    expect(rows.size).toBe(54);
    expect(new Set(tiles.map(([, r]) => r)).size).toBe(54);
    expect(system.tiles.map((t) => t.id).sort()).toEqual([...tiles.map(([id]) => id), 'scenery'].sort());
  });

  it('has no curve tighter than R195, and no flex track', () => {
    const radii = system.tiles.map((t) => tileMinRadius(system, t));
    expect(Math.min(...radii)).toBe(195);
    for (const t of system.tiles) for (const p of tileAssembly(system, t).pieces) expect(p.guide, t.id).toBeUndefined();
  });

  it('measures the straight as 275 mm, and the curve R195 as 25 + 195 · π/3 + 25 = 254.2 mm', () => {
    const [straight] = tileTracks(system, tileType(system, 'straight'))!;
    expect(straight.length).toBeCloseTo(275, 9);
    const [curve] = tileTracks(system, tileType(system, 'curve-r195'))!;
    expect(curve.length).toBeCloseTo(254.2, 1);
    expect(curve.minRadius).toBe(195);
  });

  it('measures the lane-change curve as 50 + 195 · π/6 + 220 · π/6 = 267.3 mm, its tightest curve R195', () => {
    // 102.10 + 115.19 = 217.29 mm of curve, after the two S25s.
    const [track] = tileTracks(system, tileType(system, 'lane-curve-L'))!;
    expect(track.length).toBeCloseTo(267.3, 1);
    expect(track.minRadius).toBe(195);
  });
});
