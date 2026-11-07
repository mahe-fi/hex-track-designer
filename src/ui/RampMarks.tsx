import { tileTracks, tileType } from '../catalog/tiles';
import { apothem, type Grid } from '../geometry/grid';
import { hexToPixel, type Edge } from '../geometry/hex';
import type { Point } from '../geometry/pose';
import { portPose } from '../geometry/ports';
import { hexOutlinePath } from '../geometry/svg';
import { useEditor } from '../state/editorStore';
import type { LayoutSystem } from '../systems/types';
import type { PlacedTile } from '../state/layout';
import type { RampState, RampTile } from '../state/ramps';
import { formatGrade, formatMm } from '../bom/rampParts';
import { systemOf } from '../state/document';

/** How far inside the hex edge (mm) height labels sit, and how far along it, clear of a middle-lane track. */
const LABEL_INSET = 26;
const LABEL_ALONG = 42;
/**
 * Where the grade and tile number labels sit, stacked above the hex centre (mm). Near the centre they're clear of the edge
 * height labels on every rotation, and of the track: a middle-lane straight runs through the centre, below them, and
 * curves pass at least 216 − 143 = 73 mm from it.
 */
const GRADE_Y = -48;
const NUMBER_Y = -20;
/**
 * On a tile two ramps share, each ramp has one line, its tile number and grade ("A1 ⚠ 5.9%"), the lines stacked around
 * the hex centre (mm). The edge height labels of both ramps lie at least 31.5 mm above or below the centre wherever they
 * are wide enough to reach the lines (see nearEdge), so lines between −27 and +27 mm stay clear of them.
 */
const SHARED_FIRST_Y = -14;
const SHARED_STEP = 28;
/** Chevron size along and across the track, in mm. */
const CHEVRON_LENGTH = 12;
const CHEVRON_HALF_WIDTH = 14;


/**
 * A point inside the hex near an edge, in mm around the hex centre: inset from the edge midpoint, and moved along the
 * edge so the label sits beside the track rather than on it, towards the bottom of the hex, away from the grade and
 * tile number labels above the centre.
 */
function nearEdge(g: Grid, e: Edge, otherSide = false): Point {
  const p = portPose(g, { edge: e, offset: 0 });
  const k = (apothem(g) - LABEL_INSET) / apothem(g);
  // The direction along the edge (−sin, cos), turned to point down; up for a second ramp's label on a shared tile.
  const down = (Math.cos(p.heading) >= 0 ? 1 : -1) * (otherSide ? -1 : 1);
  return { x: p.x * k - down * Math.sin(p.heading) * LABEL_ALONG, y: p.y * k + down * Math.cos(p.heading) * LABEL_ALONG };
}

/** Chevrons pointing uphill along each climbing track of a ramp tile, as path data in mm around the hex centre. */
function chevrons(system: LayoutSystem, tile: PlacedTile, ramp: RampTile): string {
  const tracks = tileTracks(system, tileType(system, tile.typeId), tile.rotation);
  return tracks
    .filter((_, k) => ramp.rising[k])
    .flatMap((track) => {
      const path = track.ends[0].edge === ramp.entryEdge ? track.path : [...track.path].reverse();
      return [1 / 3, 2 / 3].map((f) => {
        const i = Math.min(path.length - 2, Math.round(f * (path.length - 1)));
        const [a, b] = [path[i], path[i + 1]];
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const [dx, dy] = [(b.x - a.x) / len, (b.y - a.y) / len];
        const back = { x: a.x - dx * CHEVRON_LENGTH, y: a.y - dy * CHEVRON_LENGTH };
        const n = (v: number) => +v.toFixed(2);
        return (
          `M${n(back.x - dy * CHEVRON_HALF_WIDTH)} ${n(back.y + dx * CHEVRON_HALF_WIDTH)} L${n(a.x)} ${n(a.y)} ` +
          `L${n(back.x + dy * CHEVRON_HALF_WIDTH)} ${n(back.y - dx * CHEVRON_HALF_WIDTH)}`
        );
      });
    })
    .join(' ');
}

interface Props {
  ramps: RampState[];
  tiles: PlacedTile[];
  selectedIds: string[];
  /** Tiles being dragged, which are drawn at the pointer instead. */
  moving: Set<string>;
}

/**
 * What the canvas shows on ramps (docs/multi-level.md §3): chevrons pointing uphill, each tile's effective grade (amber
 * with ⚠ when steep), the ramp letter and the heights at its two ends, and for a selected ramp the height at every tile
 * edge and each tile's number in the parts list (A1, A2…). On a tile two ramps share, each ramp's number (or letter,
 * when not selected) and grade make one line, and the second ramp's height labels sit on the other side of each edge. Broken ramps get a dashed red outline. Drawn over the tiles;
 * it takes no clicks.
 */
export function RampMarks({ ramps, tiles, selectedIds, moving }: Props) {
  const system = useEditor((s) => systemOf(s.doc));
  const { grid } = system;
  const outline = hexOutlinePath(grid);
  const byId = new Map(tiles.map((t) => [t.id, t]));
  // How many working ramps list each tile, and the earlier ones per ramp tile: its slot for labels.
  const working = ramps.filter((s) => !s.problem);
  const listings = new Map<string, number>();
  for (const s of working) for (const rt of s.tiles) listings.set(rt.tileId, (listings.get(rt.tileId) ?? 0) + 1);
  const slots = new Map<string, number>(); // "letter:tile id" → 0 for the first ramp on the tile, 1 for the next…
  const seen = new Map<string, number>();
  for (const s of working) {
    for (const rt of s.tiles) {
      const n = seen.get(rt.tileId) ?? 0;
      slots.set(`${s.letter}:${rt.tileId}`, n);
      seen.set(rt.tileId, n + 1);
    }
  }
  return (
    <g pointerEvents="none">
      {ramps.map((state) => {
        if (state.problem) {
          return state.ramp.tileIds.map((id) => {
            const t = byId.get(id);
            if (!t || moving.has(id)) return null;
            const c = hexToPixel(grid, t);
            return <path key={`broken:${id}`} className="ramp-broken" transform={`translate(${c.x} ${c.y})`} d={outline} />;
          });
        }
        const selected = state.ramp.tileIds.some((id) => selectedIds.includes(id));
        const last = state.tiles.length - 1;
        return state.tiles.map((rt) => {
          const t = byId.get(rt.tileId);
          if (!t || moving.has(t.id)) return null;
          const c = hexToPixel(grid, t);
          const slot = slots.get(`${state.letter}:${t.id}`) ?? 0;
          const shared = (listings.get(t.id) ?? 0) > 1;
          const heightLabel = (e: Edge, text: string, key: string) => {
            const p = nearEdge(grid, e, slot % 2 === 1);
            return (
              <text key={key} className="ramp-label ramp-height" x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle">
                {text}
              </text>
            );
          };
          return (
            <g key={`ramp:${state.letter}:${t.id}`} transform={`translate(${c.x} ${c.y})`} className={rt.steep ? 'ramp-tile steep' : 'ramp-tile'}>
              {rt.steep && <path className="ramp-steep" d={outline} />}
              <path className="ramp-chevron" d={chevrons(system, t, rt)} />
              <text
                className="ramp-label ramp-grade"
                y={shared ? SHARED_FIRST_Y + slot * SHARED_STEP : GRADE_Y}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {shared && `${state.letter}${selected ? rt.index + 1 : ''} `}
                {rt.steep ? `⚠ ${formatGrade(rt.effectiveGrade)}` : formatGrade(rt.effectiveGrade)}
              </text>
              {rt.index === 0 && heightLabel(rt.entryEdge, `${state.letter} ${formatMm(rt.entryHeight)}`, 'low')}
              {rt.index === last && heightLabel(rt.exitEdge, `${state.letter} ${formatMm(rt.exitHeight)}`, 'high')}
              {selected && rt.index !== last && heightLabel(rt.exitEdge, formatMm(rt.exitHeight), 'exit')}
              {selected && !shared && (
                <text className="ramp-label ramp-number" y={NUMBER_Y} textAnchor="middle" dominantBaseline="middle">
                  {`${state.letter}${rt.index + 1}`}
                </text>
              )}
            </g>
          );
        });
      })}
    </g>
  );
}
