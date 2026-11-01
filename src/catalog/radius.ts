import { pieceRoutes } from '../geometry/track';
import { tileAssembly, tileType, type TileType } from './tiles';
import type { TrackSystem } from '../systems/types';

// Tight-radius info (milestone 4.2 of docs/PLAN.md): the tightest curve a layout's trains run through, against the
// radius the system's vehicles are sure to take (KATO: R249 for any vehicle that doesn't state its own minimum).

const tileCache = new WeakMap<TileType, number>();

/**
 * The tightest curve radius on a tile, in mm, over every route of its track, turnouts' diverging routes and flex track
 * included. Infinity for a tile with straight track only, or none.
 */
export function tileMinRadius(system: TrackSystem, t: TileType): number {
  let r = tileCache.get(t);
  if (r === undefined) {
    const radii = tileAssembly(system, t).pieces.flatMap((p) =>
      pieceRoutes(p)
        .flat()
        .flatMap((s) => (s.kind === 'arc' ? [s.radius] : [])),
    );
    r = Math.min(Infinity, ...radii);
    tileCache.set(t, r);
  }
  return r;
}

export interface TightestCurve {
  /** Radius in mm. */
  radius: number;
  /** The system's safe radius (`sizes.safeRadius`), in mm. */
  safeRadius: number;
  /** Whether the curve is tighter than the safe radius. */
  belowSafe: boolean;
}

/** The tightest curve among `tiles` (by type id), or null when they have no curves. */
export function tightestCurve(system: TrackSystem, tiles: readonly { typeId: string }[]): TightestCurve | null {
  const radius = Math.min(Infinity, ...[...new Set(tiles.map((t) => t.typeId))].map((id) => tileMinRadius(system, tileType(system, id))));
  if (radius === Infinity) return null;
  const { safeRadius } = system.sizes;
  return { radius, safeRadius, belowSafe: radius < safeRadius };
}

/** A radius in mm as a label, e.g. "R216" or "R190.5" (to a tenth of a millimetre). */
export function radiusLabel(radius: number): string {
  return `R${Number(radius.toFixed(1))}`;
}

/**
 * The tightest curve as a sentence for the parts list, with advice when it is tighter than the safe radius, e.g.
 * "Tightest curve R216, tighter than R249: …".
 */
export function tightestCurveText(curve: TightestCurve): string {
  const tightest = `Tightest curve ${radiusLabel(curve.radius)}`;
  if (!curve.belowSafe) return `${tightest}.`;
  return (
    `${tightest}, tighter than ${radiusLabel(curve.safeRadius)}, the radius vehicles that don't state their own ` +
    `minimum are sure to take. Check your models' minimum radius.`
  );
}
