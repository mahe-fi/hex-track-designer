import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { portKey, rotatePort, type Port } from '../../geometry/ports';
import { tilePorts, tileTracks, tileType } from '../../catalog/tiles';
import { appSystem } from '../../testing/appSystems';
import { ROKUHAN_Z } from '../../testing/systems';

const system = appSystem(ROKUHAN_Z);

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

describe('tile catalog, Rokuhan Z', () => {
  // The catalog picked from the research (milestone Z.4, 2026-11-01; widened to KATO's combinations in Z.5), with each
  // tile's ports as docs/research/rokuhan/tile-variants-3-lanes.md lists them. Where several research tiles share their
  // ports (a double straight and the double crossover), the one with the same trackwork is named.
  it.each([
    ['straight', 'Z002', 'W0 E0'],
    ['straight-offset', 'Z001', 'W−1 E+1'],
    ['straight-double', 'Z003', 'W−1 E+1 W0 E0'],
    ['straight-triple', 'Z005', 'W−1 E+1 E−1 W+1 W0 E0'],
    ['straight-outer-lanes', 'Z004', 'W−1 E+1 W+1 E−1'],
    ['curve-r190', 'Z007', 'W0 SE0'],
    ['curve-r215', 'Z006', 'W−1 NE+1'],
    ['curve-r165', 'Z008', 'W−1 SE+1'],
    ['curve-double-outer', 'Z009', 'W−1 NE+1 NE0 W0'],
    ['curve-double-inner', 'Z022', 'W−1 SE+1 W0 SE0'],
    ['curve-triple', 'Z027', 'W−1 SE+1 SE−1 W+1 W0 SE0'],
    ['curve-opposite', 'Z013', 'W0 SE0 E0 NW0'],
    ['curve-opposite-r215', 'Z010', 'W−1 NE+1 SW0 E0'],
    ['curve-double-opposite', 'Z026', 'W−1 NE+1 NE0 W0 SW0 E0'],
    ['curve-straight-L', 'Z011', 'W−1 E+1 NE0 W0'],
    ['curve-straight-R', 'Z012', 'W−1 E+1 E0 NW0'],
    ['curve-inner-straight-L', 'Z021', 'W−1 SE+1 NW0 SE0'],
    ['curve-inner-straight-R', 'Z020', 'W−1 SE+1 W0 E0'],
    ['curve-inner-straights-L', 'Z034', 'W−1 E+1 NE−1 W+1 W0 E0'],
    ['curve-inner-straights-R', 'Z035', 'W−1 E+1 E−1 NW+1 W0 E0'],
    ['curve-double-straight-L', 'Z032', 'W−1 E+1 NE−1 W+1 NE0 W0'],
    ['curve-double-straight-R', 'Z033', 'W−1 E+1 E−1 NW+1 E0 NW0'],
    ['lane-curve-L', 'Z053', 'W0 NE+1'],
    ['lane-curve-R', 'Z052', 'W−1 NE0'],
    ['lane-curve-straight-L', 'Z061', 'W−1 E+1 W0 NE+1'],
    ['lane-curve-straight-R', 'Z060', 'W−1 E+1 NW−1 E0'],
    ['s-track-L', 'Z054', 'W−1 E0'],
    ['s-track-R', 'Z055', 'W0 E+1'],
    ['s-track-double-L', 'Z079', 'W−1 E0 E−1 W0'],
    ['s-track-double-R', 'Z080', 'W0 E+1 E0 W+1'],
    ['s-track-straight-L', 'Z069', 'W−1 E0 E−1 W+1'],
    ['s-track-straight-R', 'Z070', 'W−1 E+1 E0 W+1'],
    ['s-track-curve-L', 'Z071', 'W−1 E0 NE0 W0'],
    ['s-track-curve-R', 'Z072', 'W0 E+1 E0 NW0'],
    ['turnout-L', 'Z116', 'W0 E0 E−1'],
    ['turnout-R', 'Z117', 'W0 E0 E+1'],
    ['turnout-outer-L', 'Z118', 'W−1 E+1 E0'],
    ['turnout-outer-R', 'Z119', 'W+1 E−1 E0'],
    ['turnout-parallel-L', 'Z122', 'W−1 E+1 W0 E0 E−1'],
    ['turnout-parallel-R', 'Z123', 'W−1 E+1 E0 W0 W+1'],
    ['turnout-outer-straight-L', 'Z120', 'W−1 E+1 E−1 W+1 W0'],
    ['turnout-outer-straight-R', 'Z121', 'W−1 E+1 W+1 E−1 E0'],
    ['turnout-curve-L', 'Z124', 'W0 SE0 SE−1 NW+1 NW0'],
    ['turnout-curve-R', 'Z125', 'W0 SE0 W+1 E−1 E0'],
    ['turnouts-facing-L', 'Z138', 'W−1 E+1 E0 E−1 W+1 W0'],
    ['turnouts-facing-R', 'Z139', 'W+1 E−1 E0 E+1 W−1 W0'],
    ['turnout-s-track-L', 'Z136', 'W−1 E0 E−1 W+1 W0'],
    ['turnout-s-track-R', 'Z137', 'W0 E+1 W+1 E−1 E0'],
    ['double-crossover', 'Z150', 'W−1 E+1 W0 E0'],
    ['double-crossover-straight', 'Z151', 'W−1 E+1 E−1 W+1 E0 W0'],
    ['double-crossover-curve-L', 'Z152', 'W−1 SE+1 SE−1 NW+1 SE0 NW0'],
    ['double-crossover-curve-R', 'Z153', 'W−1 SE+1 E−1 W+1 E0 W0'],
  ])('%s has the ports of research tile %s', (id, _researchId, ports) => {
    expect(hasPorts(id, research(ports))).toBe(true);
  });

  // The rest of the research's three-lane tiles, taken in whole in Z.6: their ids are the research's (z014 for Z014),
  // and their ports are read from the research data file.
  const researchPorts = new Map(
    [...readFileSync('docs/research/rokuhan/tile-variants-3-lanes.md', 'utf8').matchAll(/^\| (Z\d{3}) \| ([^|]+) \|/gm)].map(
      ([, id, tracks]) => [id, [...tracks.matchAll(/\b(NE|NW|SE|SW|E|W)[+−]?\d/g)].map((m) => m[0]).join(' ')],
    ),
  );
  it.each(system.tiles.filter((t) => /^z\d{3}$/.test(t.id)).map((t) => [t.id]))('%s has the ports of its research tile', (id) => {
    expect(hasPorts(id, research(researchPorts.get(id.toUpperCase())!))).toBe(true);
  });

  it('has every tile of the research, 153, and a scenery tile', () => {
    expect(researchPorts.size).toBe(153);
    expect(system.tiles).toHaveLength(154);
  });

  it('measures the lane-change curve as 43.3 mm + 165.5 · π/3 = 216.6 mm of flex track, at R165.5', () => {
    const [track] = tileTracks(system, tileType(system, 'lane-curve-L'))!;
    expect(track.length).toBeCloseTo(216.6, 1);
    expect(track.minRadius).toBe(165.5);
  });

  it('measures the triple curve at R165.5, R190.5 and R215.5: 173.3, 199.5 and 225.7 mm of flex track', () => {
    const tracks = tileTracks(system, tileType(system, 'curve-triple'))!;
    expect(tracks.map((t) => t.minRadius)).toEqual([165.5, 190.5, 215.5]);
    expect(tracks.map((t) => Math.round(t.length * 10) / 10)).toEqual([173.3, 199.5, 225.7]);
  });
});
