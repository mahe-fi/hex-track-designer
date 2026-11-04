import { tileType } from '../catalog/tiles';
import { advance, advanceAll, deg, distance, type Point, type Pose, type Segment } from '../geometry/pose';
import { portPose, snapToPort, type Port } from '../geometry/ports';
import { pieceRoutes, rotateAssembly, sampleRoute } from '../geometry/track';
import type { TrackSystem } from '../systems/types';

// The test-fit kits (docs/rokuhan-z-l.md, milestone ZL.5): full-size sheets to lay real track on, one kit per track
// system. Each sheet shows one tile of the system's catalog, its track drawn from the system's own pieces, so a kit
// follows its catalog. Coordinates are mm about the hex centre, y down (south), as in the rest of the app.

/** One sheet of a kit: a tile of the catalog, and what laying its track checks. */
export interface KitSheet {
  /** Sheet number, e.g. "L1". */
  id: string;
  /** The catalog tile the sheet shows. */
  tileId: string;
  /** What the sheet checks, for its title. */
  checks: string;
}

/** A kit: the sheets for one track system, and whether it has bending guides for flex track. */
export interface Kit {
  /** Folder name under test-fit/, the system's id. */
  id: string;
  systemId: string;
  /** Width of the track's roadbed in mm, drawn as a band either side of the centreline. */
  roadbed: number;
  sheets: readonly KitSheet[];
  /** True for a system with printed curves: the kit includes the curve guides (see guides.ts). */
  guides: boolean;
}

/**
 * The kits. Rokuhan Z (L)'s sheets cover every stock shape of its catalog: the straight and the turnout's two routes,
 * the S-track and the lane-change curve, the double curve, the double crossover. Rokuhan Z's are the study's B sheets
 * with the lane-change curve added, for its guide. KATO N's are the tiles HEX TRAK's deck doesn't have and the
 * research found, with the largest misses: the #6 turnout (2.28 mm, which docs/research says to check on real track
 * first), the compact turnout (1.99 mm) and the wide S (1.23 mm). Rokuhan's roadbed is 16 mm wide
 * (docs/background/rokuhan-track-lineup.md); KATO's is taken as 25 mm, still to measure (docs/tile-design.md).
 */
export const KITS: readonly Kit[] = [
  {
    id: 'rokuhan-z-l',
    systemId: 'rokuhan-z-l',
    roadbed: 16,
    guides: false,
    sheets: [
      { id: 'L1', tileId: 'turnout-parallel-L', checks: 'straight and turnout' },
      { id: 'L2', tileId: 'lane-curve-s-track-L', checks: 'S-track and lane-change curve' },
      { id: 'L3', tileId: 'curve-double', checks: 'double curve R195 + R220' },
      { id: 'L4', tileId: 'double-crossover', checks: 'double crossover' },
    ],
  },
  {
    id: 'rokuhan-z',
    systemId: 'rokuhan-z',
    roadbed: 16,
    guides: true,
    sheets: [
      { id: 'B1', tileId: 'turnout-parallel-L', checks: 'straight and turnout' },
      { id: 'B2', tileId: 'curve-triple', checks: 'printed curves R165.5, R190.5, R215.5' },
      { id: 'B3', tileId: 'lane-curve-L', checks: 'printed lane-change curve' },
    ],
  },
  {
    id: 'kato-n',
    systemId: 'kato-n',
    roadbed: 25,
    guides: false,
    sheets: [
      { id: 'K1', tileId: 'turnout6-parallel-L', checks: '#6 turnout' },
      { id: 'K2', tileId: 'turnout-compact-L-parallel', checks: 'compact turnout' },
      { id: 'K3', tileId: 's-track-wide-curve-L', checks: 'wide S-track and curve' },
      { id: 'K4', tileId: 'turnout6-facing-4-L', checks: '#6 turnout facing a #4' },
    ],
  },
];

/** One track of a sheet: one primitive of the tile, with everything drawn and written for it. */
export interface SheetTrack {
  /** Its centrelines, one polyline per route of each piece (a turnout has two). */
  lines: Point[][];
  /** Where pieces join, and the track's ends: a tick goes across the track at each. */
  joints: Pose[];
  /** The ports its ends lie on, in the order of the primitive's ends. */
  ports: Port[];
  /** How far its worst end misses its port, in mm. */
  miss: number;
  /** The legend line, e.g. "Turnout left, W0, E0, E−1: S55 + EP490-13L + R490-13 + S110C", pieces in laying order. */
  label: string;
}

const EDGE_NAMES = ['E', 'SE', 'SW', 'W', 'NW', 'NE'];

/** A port as the research and the sheets write it: edge and offset, e.g. "W−1", "NE0", "E+1". */
export function portName(p: Port): string {
  const sign = p.offset > 0 ? '+' : p.offset < 0 ? '−' : '';
  return `${EDGE_NAMES[p.edge]}${sign}${Math.abs(p.offset)}`;
}

const KIND_NAMES: Record<string, string> = {
  straight: 'Straight',
  curve60: 'Curve',
  laneCurve60: 'Lane-change curve',
  sTrack: 'S-track',
  turnout: 'Turnout',
  doubleCrossover: 'Double crossover',
  compactTurnout: 'Compact turnout',
  wideS: 'Wide S-track',
  turnout4: '#4 turnout',
  turnout6: '#6 turnout',
  wye: 'Wye',
  wyeLadder: 'Wye with #4 turnouts',
  crossover: 'Crossover',
};

/** Polylines along a route from `pose`: a sideways shift (a double-track piece's second track) starts a new one. */
function routeLines(pose: Pose, segs: Segment[]): Point[][] {
  const lines: Point[][] = [];
  let start = pose;
  let run: Segment[] = [];
  const flush = () => {
    if (run.length) lines.push(sampleRoute(start, run, 0.5));
    start = advanceAll(start, run);
    run = [];
  };
  for (const s of segs) {
    if (s.kind === 'shift') {
      flush();
      start = advance(start, s);
    } else run.push(s);
  }
  flush();
  return lines;
}

/** A piece as the legend names it: its code, and for flex track the guide it is bent on. */
const pieceLabel = (code: string, guide?: string) => (guide ? `${code} on guide ${guide}` : code);

/** The tracks of a kit sheet: each primitive of its tile, laid from the system's pieces as the tile places it. */
export function sheetTracks(system: TrackSystem, sheet: KitSheet): SheetTrack[] {
  const tile = tileType(system, sheet.tileId);
  return tile.primitives.map(({ prim, rotation }) => {
    const asm = rotateAssembly(system.primitives.assembly(prim), deg(60 * rotation));
    const lines = asm.pieces.flatMap((p) => pieceRoutes(p).flatMap((segs) => routeLines(p.pose, segs)));
    const joints = [
      ...asm.pieces.map((p) => p.pose),
      ...asm.pieces.flatMap((p) => pieceRoutes(p).map((segs) => advanceAll(p.pose, segs))),
    ];
    const ports = asm.endpoints.map((e) => {
      const port = snapToPort(system.grid, e);
      if (!port) throw new Error(`Sheet ${sheet.id}: a track end of ${tile.name} misses every port`);
      return port;
    });
    const miss = Math.max(...asm.endpoints.map((e, i) => distance(e, portPose(system.grid, ports[i]))));
    const side = prim.dir ?? prim.hand;
    const kind = `${KIND_NAMES[prim.kind] ?? prim.kind}${side ? (side === 'L' ? ' left' : ' right') : ''}`;
    const route = ports.length === 2 ? `${portName(ports[0])} → ${portName(ports[1])}` : ports.map(portName).join(', ');
    const pieces = asm.pieces.map((p) => pieceLabel(p.code, p.guide)).join(' + ');
    return { lines, joints: dedupe(joints), ports, miss, label: `${kind}, ${route}: ${pieces}` };
  });
}

/** Poses less than 0.01 mm apart are one joint (a piece's end is the next one's start). */
function dedupe(poses: Pose[]): Pose[] {
  const out: Pose[] = [];
  for (const p of poses) if (!out.some((q) => distance(p, q) < 0.01)) out.push(p);
  return out;
}

/** How a miss is written on a sheet and in the results table: "exact" or e.g. "0.14 mm". */
export function missText(miss: number): string {
  return miss < 0.005 ? 'exact' : `${miss.toFixed(2)} mm`;
}
