import { tileType } from '../catalog/tiles';
import { advance, advanceAll, deg, distance, type Point, type Pose, type Segment } from '../geometry/pose';
import { portPose, snapToPort, type Port } from '../geometry/ports';
import { pieceRoutes, rotateAssembly, sampleRoute } from '../geometry/track';
import type { LayoutSystem } from '../systems/types';

// The test-fit kits (test-fit/README.md): full-size sheets to lay real track on, one kit per track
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

/** A kit: the sheets for one layout system, and whether it has bending guides for flex track. */
export interface Kit {
  /** Folder name under test-fit/, the system's id. */
  id: string;
  systemId: string;
  /**
   * The paper a sheet is drawn for, portrait: A3, also printed as two A4 halves, or A4 for a hex small enough to fit
   * on one page.
   */
  paper: 'A3' | 'A4';
  /** Width of the track's roadbed in mm, drawn as a band either side of the centreline. */
  roadbed: number;
  sheets: readonly KitSheet[];
  /** True for a system with printed curves: the kit includes the curve guides (see guides.ts). */
  guides: boolean;
}

/**
 * The kits. Z Hex Track 275's sheets cover every stock shape of its catalog: the straight and the turnout's two routes,
 * the S-track and the lane-change curve, the double curve, the double crossover. Z Hex Track 220's are its B sheets
 * with the lane-change curve added, for its guide. Hex TRAK's are the tiles Hex TRAK's deck doesn't have and the
 * research found, with the largest misses: the #6 turnout (2.28 mm, which docs/research says to check on real track
 * first), the compact turnout (1.99 mm) and the wide S (1.23 mm). T Hex Track 180's cover every stock shape of its
 * catalog: the straight and the turnout, the two 60° curves, the S-curves one and two lanes over, the lane-change
 * curve, the lane swap and both crossings; its 180 mm hex fits on A4. Rokuhan's roadbed is 16 mm wide
 * (docs/background/rokuhan-track-lineup.md), Eishindo's 12.5 mm (docs/background/eishindo-track-lineup.md); KATO's is
 * taken as 25 mm, still to measure (docs/tile-design.md).
 */
export const KITS: readonly Kit[] = [
  {
    id: 'z-hex-track-275',
    paper: 'A3',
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
    id: 'z-hex-track-220',
    paper: 'A3',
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
    id: 'hex-trak',
    paper: 'A3',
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
  {
    id: 't-hex-track-180',
    systemId: 'eishindo-t',
    paper: 'A4',
    roadbed: 12.5,
    guides: false,
    sheets: [
      { id: 'T1', tileId: 't168', checks: 'straight and turnout' },
      { id: 'T2', tileId: 't018', checks: 'curves R157.5 and R145' },
      { id: 'T3', tileId: 't080', checks: 'S-curve and lane-change curve' },
      { id: 'T4', tileId: 't046', checks: 'double S-curve' },
      { id: 'T5', tileId: 't258', checks: 'lane swap over the 30° crossing' },
      { id: 'T6', tileId: 't259', checks: '30° crossing' },
      { id: 'T7', tileId: 't260', checks: '90° crossing' },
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
  curve60Split: 'Curve',
  laneCurveIn: 'Lane-change curve',
  laneCurveOut: 'Lane-change curve',
  laneCurveOutSplit: 'Lane-change curve',
  sTrack2: 'Double S-curve',
  sTrack2Bend: 'Two-lane bend',
  crossing: 'Crossing',
  crossingSwap: 'Lane swap',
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

/** Where a route's track starts after a shift: a double-track piece's second track, a crossing's second leg. */
function shiftedStarts(pose: Pose, segs: Segment[]): Pose[] {
  const starts: Pose[] = [];
  let p = pose;
  for (const s of segs) {
    p = advance(p, s);
    if (s.kind === 'shift') starts.push(p);
  }
  return starts;
}

/** A piece as the legend names it: its code, and for flex track the guide it is bent on. */
const pieceLabel = (code: string, guide?: string) => (guide ? `${code} on guide ${guide}` : code);

/** The tracks of a kit sheet: each primitive of its tile, laid from the system's pieces as the tile places it. */
export function sheetTracks(system: LayoutSystem, sheet: KitSheet): SheetTrack[] {
  const tile = tileType(system, sheet.tileId);
  return tile.primitives.map(({ prim, rotation }) => {
    const asm = rotateAssembly(system.primitives.assembly(prim), deg(60 * rotation));
    const lines = asm.pieces.flatMap((p) => pieceRoutes(p).flatMap((segs) => routeLines(p.pose, segs)));
    const joints = [
      ...asm.pieces.map((p) => p.pose),
      ...asm.pieces.flatMap((p) => pieceRoutes(p).map((segs) => advanceAll(p.pose, segs))),
      ...asm.pieces.flatMap((p) => pieceRoutes(p).flatMap((segs) => shiftedStarts(p.pose, segs))),
    ];
    const ports = asm.endpoints.map((e) => {
      const port = snapToPort(system.grid, e);
      if (!port) throw new Error(`Sheet ${sheet.id}: a track end of ${tile.name} misses every port`);
      return port;
    });
    const miss = Math.max(...asm.endpoints.map((e, i) => distance(e, portPose(system.grid, ports[i]))));
    const side = prim.dir ?? prim.hand;
    // A crossing's angle, e.g. "Crossing 30° right".
    const { angle: a } = prim as { angle?: unknown };
    const angle = typeof a === 'number' ? ` ${a}°` : '';
    const kind = `${KIND_NAMES[prim.kind] ?? prim.kind}${angle}${side ? (side === 'L' ? ' left' : ' right') : ''}`;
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
