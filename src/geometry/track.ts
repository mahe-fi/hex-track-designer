import { pieceIn, type PieceTable } from '../catalog/pieces';
import { advance, advanceAll, rotatePose, type Point, type Pose, type Segment } from './pose';

/**
 * A piece laid at `pose` (its start). `routes` are the piece's own routes, as its table defines them (curves turning
 * right); `mirrored` flips curves to turn left. A piece of flex track has the routes it is bent to, and the printed
 * guide that holds it in shape.
 */
export interface PlacedPiece {
  code: string;
  routes: Segment[][];
  pose: Pose;
  mirrored: boolean;
  /** For flex track: the name of the printed guide it is laid on, e.g. "R190.5 60°". */
  guide?: string;
}

/** Pieces laid as connected chains, plus every loose end (start and ends), facing outward. */
export interface Assembly {
  pieces: PlacedPiece[];
  endpoints: Pose[];
}

/** A segment mirrored left for right: arcs turn the other way, shifts go to the other side and turn the other way. */
function mirrorSegment(s: Segment): Segment {
  if (s.kind === 'arc') return { ...s, angle: -s.angle };
  if (s.kind === 'shift') return { ...s, lateral: -s.lateral, ...(s.turn === undefined ? {} : { turn: -s.turn }) };
  return s;
}

/** The routes a placed piece lays, turned the way it was laid. */
export function pieceRoutes(p: PlacedPiece): Segment[][] {
  const { routes } = p;
  if (!p.mirrored) return routes;
  return routes.map((segs) => segs.map(mirrorSegment));
}

/** A run of pieces laid end to end from a pose, like a turtle. */
export class TrackChain {
  readonly assembly: AssemblyBuilder;
  pose: Pose;

  constructor(assembly: AssemblyBuilder, pose: Pose) {
    this.assembly = assembly;
    this.pose = pose;
  }

  straight(code: string): this {
    return this.lay(code, false);
  }

  curve(code: string, dir: 'L' | 'R'): this {
    return this.lay(code, dir === 'L');
  }

  /**
   * Lay a piece of flex track (`code`, from the table) bent to `segments`, on the printed guide `guide`. Like the table's
   * curves, `segments` turn right; `dir` L mirrors them to turn left.
   */
  flex(code: string, segments: Segment[], dir: 'L' | 'R', guide: string): this {
    pieceIn(this.assembly.table, code); // throws for a piece the system doesn't have
    const placed: PlacedPiece = { code, routes: [segments], pose: this.pose, mirrored: dir === 'L', guide };
    this.assembly.pieces.push(placed);
    this.pose = advanceAll(this.pose, pieceRoutes(placed)[0]);
    return this;
  }

  /** Lay a turnout; the chain continues on the straight route, `branch` builds on the diverging one. */
  turnout(code: string, branch: (diverging: TrackChain) => void): this {
    const placed = this.assembly.place(code, this.pose, false);
    const [main, diverging] = pieceRoutes(placed);
    this.assembly.pieces.push(placed);
    branch(this.assembly.chain(advanceAll(this.pose, diverging)));
    this.pose = advanceAll(this.pose, main);
    return this;
  }

  /**
   * Run into a turnout from the far end of its route `via` (1 = diverging), as where a branch joins a through track.
   * The chain continues out of the turnout's points end; `other` builds from the far end of its other route.
   */
  trailingTurnout(code: string, via: 0 | 1, other: (c: TrackChain) => void): this {
    const { routes } = pieceIn(this.assembly.table, code);
    // Trace the route backwards: reverse the segment order and turn the other way.
    const back = [...routes[via]].reverse().map((s) => (s.kind === 'arc' ? { ...s, angle: -s.angle } : s));
    const out = advanceAll(this.pose, back);
    const pose = { ...out, heading: out.heading + Math.PI };
    this.assembly.pieces.push({ code, routes, pose, mirrored: false });
    other(this.assembly.chain(advanceAll(pose, routes[1 - via])));
    this.pose = out;
    return this;
  }

  /**
   * Lay a double-track piece whose route 1 is the second track (it starts with a sideways shift);
   * further routes are drawn only. The chain continues on route 0; `second`, if given, builds on from route 1's end.
   */
  doubleTrack(code: string, second?: (c: TrackChain) => void): this {
    const placed = this.assembly.place(code, this.pose, false);
    const [main, other] = pieceRoutes(placed);
    this.assembly.pieces.push(placed);
    const secondStart = advance(this.pose, other[0]);
    this.assembly.loose.push({ ...secondStart, heading: secondStart.heading + Math.PI });
    const chain = this.assembly.chain(advanceAll(this.pose, other));
    second?.(chain);
    this.pose = advanceAll(this.pose, main);
    return this;
  }

  /**
   * Lay a crossing whose route 1 is its second leg (it starts with a shift to the leg's near end). The chain continues
   * along route 0. `second` builds on from both ends of the second leg: `ahead` from its far end, `behind` from its near
   * end, heading away from the crossing. The table's second leg turns right of the first; `side` L mirrors the piece so
   * it turns left.
   */
  crossing(code: string, side: 'L' | 'R', second: (ahead: TrackChain, behind: TrackChain) => void): this {
    const placed = this.assembly.place(code, this.pose, side === 'L');
    const [main, leg] = pieceRoutes(placed);
    this.assembly.pieces.push(placed);
    const near = advance(this.pose, leg[0]);
    second(this.assembly.chain(advanceAll(this.pose, leg)), this.assembly.chain({ ...near, heading: near.heading + Math.PI }));
    this.pose = advanceAll(this.pose, main);
    return this;
  }

  private lay(code: string, mirrored: boolean): this {
    const placed = this.assembly.place(code, this.pose, mirrored);
    this.assembly.pieces.push(placed);
    this.pose = advanceAll(this.pose, pieceRoutes(placed)[0]);
    return this;
  }
}

class AssemblyBuilder {
  /** Where the pieces' geometry comes from. */
  readonly table: PieceTable;
  pieces: PlacedPiece[] = [];
  chains: TrackChain[] = [];
  /** Loose ends that are not chain ends, such as the start of a double-track piece's second track. */
  loose: Pose[] = [];

  constructor(table: PieceTable) {
    this.table = table;
  }

  /** A piece from the table at `pose`, not yet added to the assembly. */
  place(code: string, pose: Pose, mirrored: boolean): PlacedPiece {
    return { code, routes: pieceIn(this.table, code).routes, pose, mirrored };
  }

  chain(pose: Pose): TrackChain {
    const c = new TrackChain(this, pose);
    this.chains.push(c);
    return c;
  }
}

/** Build track from `start` (heading into the tile), with pieces from `table`. */
export function buildAssembly(table: PieceTable, start: Pose, build: (chain: TrackChain) => void): Assembly {
  const b = new AssemblyBuilder(table);
  build(b.chain(start));
  return {
    pieces: b.pieces,
    endpoints: [{ ...start, heading: start.heading + Math.PI }, ...b.chains.map((c) => c.pose), ...b.loose],
  };
}

export function rotateAssembly(a: Assembly, angle: number): Assembly {
  return {
    pieces: a.pieces.map((p) => ({ ...p, pose: rotatePose(p.pose, angle) })),
    endpoints: a.endpoints.map((e) => rotatePose(e, angle)),
  };
}

export function mergeAssemblies(parts: Assembly[]): Assembly {
  return {
    pieces: parts.flatMap((a) => a.pieces),
    endpoints: parts.flatMap((a) => a.endpoints),
  };
}

/**
 * Points along one route's centreline from `start`, about `step` mm apart, including both ends.
 * A `shift` jumps sideways to a second track without laying any.
 */
export function sampleRoute(start: Pose, segs: Segment[], step = 5): Point[] {
  const points: Point[] = [{ x: start.x, y: start.y }];
  let pose = start;
  for (const s of segs) {
    if (s.kind === 'shift') {
      pose = advance(pose, s);
      points.push({ x: pose.x, y: pose.y });
      continue;
    }
    const length = s.kind === 'line' ? s.length : (s.radius * Math.abs(s.angle) * Math.PI) / 180;
    const n = Math.max(1, Math.ceil(length / step));
    for (let i = 1; i <= n; i++) {
      const part: Segment = s.kind === 'line' ? { ...s, length: (s.length * i) / n } : { ...s, angle: (s.angle * i) / n };
      points.push(advance(pose, part));
    }
    pose = advance(pose, s);
  }
  return points;
}

/** Points along every track centreline in an assembly, about `step` mm apart. */
export function samplePoints(a: Assembly, step = 5): Point[] {
  return a.pieces.flatMap((p) => pieceRoutes(p).map((segs) => sampleRoute(p.pose, segs, step))).flat();
}
