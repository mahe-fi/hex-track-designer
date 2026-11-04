import { distinctRotations, tilePorts, type TileType } from '../catalog/tiles';
import { hexKey, neighbor, oppositeEdge, type Axial, type Edge } from '../geometry/hex';
import { matingPort, portKey, type Port } from '../geometry/ports';
import { checkConnections, heightsAt, portHeight } from './connections';
import { overlappingIds } from './layout';
import { HEIGHT_TOLERANCE, rampHeights, rampStates, type RampLayout } from './ramps';
import type { TrackSystem } from '../systems/types';

// "Fits here" (milestone Z.6 of docs/rokuhan-z-scale.md): for an empty hex next to open track ends, the tiles that
// connect to them. Plain logic on ports, from the connection check (state/connections.ts).

/** A tile type and the rotation it fits in. */
export interface Fit {
  typeId: string;
  rotation: number;
}

/** What a tile on a hex must match: per edge with a neighbour, the ports it needs there (none if the neighbour has no track). */
export interface HexNeeds {
  /** Ports a tile on the hex must have, from the open track ends that face it. */
  required: Port[];
  /** Edges with a neighbouring tile on the level: a tile may put ports there only where `required` has them. */
  closedEdges: Edge[];
}

/**
 * What a tile on `hex` at `level` must match: the open track ends of the layout that face it (as ports on the hex), and
 * the edges where it has a neighbour at that level's height (a ramp counts at its height on that edge). Tiles lying on
 * others are left out, as in the connection check.
 */
export function hexNeeds(system: TrackSystem, layout: RampLayout, hex: Axial, level: number): HexNeeds {
  const ramps = rampHeights(system, layout, rampStates(system, layout));
  const height = level * system.sizes.levelSpacing;
  const atHeight = (h: number) => Math.abs(h - height) < HEIGHT_TOLERANCE;
  const byId = new Map(layout.tiles.map((t) => [t.id, t]));
  const target = hexKey(hex);
  const required = checkConnections(system, layout.tiles, ramps)
    .filter((e) => e.status === 'open' && hexKey(neighbor(e.hex, e.port.edge)) === target)
    .filter((e) => atHeight(portHeight(system, byId.get(e.tileId)!, e.port, ramps)))
    .map((e) => matingPort(e.port));
  const parked = overlappingIds(layout.tiles);
  const closedEdges = ([0, 1, 2, 3, 4, 5] as Edge[]).filter((e) => {
    const n = hexKey(neighbor(hex, e));
    return layout.tiles.some((t) => !parked.has(t.id) && hexKey(t) === n && heightsAt(system, t, oppositeEdge(e), ramps).some(atHeight));
  });
  // An open end faces the hex from a neighbour, so that edge is closed too: no other ports may go there.
  for (const p of required) if (!closedEdges.includes(p.edge)) closedEdges.push(p.edge);
  return { required, closedEdges };
}

/**
 * Whether a click on `hex` picks it for "fits here" on `level`: it has no tile on that level (a tile on another level
 * doesn't count), and open track ends on that level face it. When true, the click picks the hex rather than selecting a
 * tile on another level there.
 */
export function picksForFits(system: TrackSystem, layout: RampLayout, hex: Axial, level: number): boolean {
  if (layout.tiles.some((t) => t.q === hex.q && t.r === hex.r && t.level === level)) return false;
  return hexNeeds(system, layout, hex, level).required.length > 0;
}

/** Whether a tile with `ports` meets every required port, and puts no others on a closed edge. */
function fits(ports: readonly Port[], needs: HexNeeds): boolean {
  const keys = new Set(ports.map(portKey));
  const required = new Set(needs.required.map(portKey));
  if (![...required].every((k) => keys.has(k))) return false;
  return ports.every((p) => !needs.closedEdges.includes(p.edge) || required.has(portKey(p)));
}

/**
 * The tiles of `candidates` that fit a hex with these needs, in every rotation that looks different, and both hands
 * (a mirror image is a tile of its own). None when no open end faces the hex: then nothing needs fitting.
 */
export function fitsFor(system: TrackSystem, needs: HexNeeds, candidates: readonly TileType[] = system.tiles): Fit[] {
  if (needs.required.length === 0) return [];
  return candidates.flatMap((t) =>
    distinctRotations(system, t)
      .filter((rotation) => fits(tilePorts(system, t, rotation), needs))
      .map((rotation) => ({ typeId: t.id, rotation })),
  );
}

/**
 * The fit to use for a palette entry, which shows a left/right pair as one tile: the tile's own first fit, else its
 * mirror image's. Undefined when neither hand fits.
 */
export function entryFit(fits: readonly Fit[], tile: TileType): Fit | undefined {
  return fits.find((f) => f.typeId === tile.id) ?? fits.find((f) => f.typeId === tile.companionId);
}
