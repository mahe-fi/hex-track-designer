import { piece } from '../catalog/pieces';
import { advanceAll, rotatePose, type Pose, type Segment } from './pose';

/** A KATO piece laid at `pose` (its start). `mirrored` flips curves to turn left. */
export interface PlacedPiece {
  code: string;
  pose: Pose;
  mirrored: boolean;
}

/** Pieces laid as connected chains, plus every loose end (start and ends), facing outward. */
export interface Assembly {
  pieces: PlacedPiece[];
  endpoints: Pose[];
}

export function pieceRoutes(p: PlacedPiece): Segment[][] {
  const { routes } = piece(p.code);
  if (!p.mirrored) return routes;
  return routes.map((segs) => segs.map((s) => (s.kind === 'arc' ? { ...s, angle: -s.angle } : s)));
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

  /** Lay a turnout; the chain continues on the straight route, `branch` builds on the diverging one. */
  turnout(code: string, branch: (diverging: TrackChain) => void): this {
    const placed = { code, pose: this.pose, mirrored: false };
    const [main, diverging] = pieceRoutes(placed);
    this.assembly.pieces.push(placed);
    branch(this.assembly.chain(advanceAll(this.pose, diverging)));
    this.pose = advanceAll(this.pose, main);
    return this;
  }

  private lay(code: string, mirrored: boolean): this {
    const placed = { code, pose: this.pose, mirrored };
    this.assembly.pieces.push(placed);
    this.pose = advanceAll(this.pose, pieceRoutes(placed)[0]);
    return this;
  }
}

class AssemblyBuilder {
  pieces: PlacedPiece[] = [];
  chains: TrackChain[] = [];

  chain(pose: Pose): TrackChain {
    const c = new TrackChain(this, pose);
    this.chains.push(c);
    return c;
  }
}

/** Build track from `start` (heading into the tile). */
export function buildAssembly(start: Pose, build: (chain: TrackChain) => void): Assembly {
  const b = new AssemblyBuilder();
  build(b.chain(start));
  return {
    pieces: b.pieces,
    endpoints: [{ ...start, heading: start.heading + Math.PI }, ...b.chains.map((c) => c.pose)],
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
