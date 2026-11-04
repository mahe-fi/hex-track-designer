import { EDGES } from '../geometry/hex';
import { portPose } from '../geometry/ports';
import type { Point } from '../geometry/pose';
import type { TrackSystem } from '../systems/types';
import { missText, portName, sheetTracks, type Kit, type KitSheet } from './sheets';

// A kit sheet as a list of shapes on an A3 portrait page, in page mm (y down), for the script to render as PDF and SVG.

/** A3 portrait, in mm. */
export const A3 = { w: 297, h: 420 };

/** Rokuhan's Classic Track roadbed is 16 mm wide (docs/background/rokuhan-track-lineup.md): drawn as a dashed band. */
const ROADBED = 16;
/** Page y of the hex's top corner: room above for the title, below for the legend and the 100 mm bar. */
const HEX_TOP = 36;
const COLORS = ['#c0392b', '#1f6fb2', '#2e8b57', '#8e44ad'];

export type Shape =
  | { kind: 'poly'; points: Point[]; width: number; color: string; dash?: number[] }
  | { kind: 'text'; x: number; y: number; str: string; size: number; bold?: boolean; align?: 'left' | 'right' | 'center' };

/** The polyline `d` mm to the left of `points` (for the roadbed's edges). */
function offsetLine(points: Point[], d: number): Point[] {
  return points.map((p, i) => {
    const q = points[Math.min(i + 1, points.length - 1)];
    const o = points[Math.max(i - 1, 0)];
    const dx = q.x - o.x;
    const dy = q.y - o.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dy / len) * d, y: p.y - (dx / len) * d };
  });
}

/**
 * The shapes of one sheet of `kit`, for `system`: title and instructions, the hex outline, a tick at every lane of
 * every edge, each track's centreline in colour with its roadbed as a dashed band and a tick at every joint, the ports
 * the tracks end on, a legend with each track's pieces and expected fit, and a 100 mm bar to check the print scale.
 */
export function sheetShapes(system: TrackSystem, kit: Kit, sheet: KitSheet): Shape[] {
  const shapes: Shape[] = [];
  const g = system.grid;
  const edge = g.acrossFlats / Math.sqrt(3);
  const centre = { x: A3.w / 2, y: HEX_TOP + edge };
  const P = (p: Point): Point => ({ x: centre.x + p.x, y: centre.y + p.y });
  const poly = (points: Point[], width: number, color: string, dash?: number[]) =>
    shapes.push({ kind: 'poly', points: points.map(P), width, color, ...(dash ? { dash } : {}) });
  const text = (x: number, y: number, str: string, size = 3.4, extra: Partial<Extract<Shape, { kind: 'text' }>> = {}) =>
    shapes.push({ kind: 'text', x, y, str, size, ...extra });

  text(14, 14, `Test fit · ${system.name} · sheet ${sheet.id}: ${sheet.checks}`, 5.2, { bold: true });
  text(14, 21, `Print at 100% (actual size) on A3 portrait, and check the 100 mm bar. Record the results in test-fit/${kit.id}/README.md.`, 3);
  text(
    14,
    26,
    `Hex ${g.acrossFlats} mm across the flats, edge ${edge.toFixed(1)} mm · lanes ${g.laneSpacing} mm apart · ` +
      `grey band: ${ROADBED} mm roadbed · ticks across the track: piece joints and track ends`,
    3,
  );

  // The hex, pointy-top: corners at 30° + 60° k.
  const corners = [0, 1, 2, 3, 4, 5, 0].map((k) => ({ x: edge * Math.cos(((30 + 60 * k) * Math.PI) / 180), y: edge * Math.sin(((30 + 60 * k) * Math.PI) / 180) }));
  poly(corners, 0.5, '#000');

  // A tick across every edge at every lane, longer at the midpoint (lane 0).
  for (const e of EDGES) {
    for (let k = -g.maxOffset; k <= g.maxOffset; k++) {
      const p = portPose(g, { edge: e, offset: k });
      const nx = Math.cos(p.heading);
      const ny = Math.sin(p.heading);
      const inside = k === 0 ? 9 : 6;
      poly([{ x: p.x - nx * inside, y: p.y - ny * inside }, { x: p.x + nx * 4, y: p.y + ny * 4 }], k === 0 ? 0.45 : 0.3, '#555');
    }
  }
  poly([{ x: -4, y: 0 }, { x: 4, y: 0 }], 0.25, '#777');
  poly([{ x: 0, y: -4 }, { x: 0, y: 4 }], 0.25, '#777');

  const tracks = sheetTracks(system, sheet);
  const labelled = new Set<string>();
  tracks.forEach((t, i) => {
    const color = COLORS[i % COLORS.length];
    for (const line of t.lines) {
      poly(offsetLine(line, ROADBED / 2), 0.25, '#999', [1.5, 1]);
      poly(offsetLine(line, -ROADBED / 2), 0.25, '#999', [1.5, 1]);
    }
    for (const line of t.lines) poly(line, 0.45, color);
    for (const j of t.joints) {
      const lx = -Math.sin(j.heading);
      const ly = Math.cos(j.heading);
      poly([{ x: j.x - lx * 10, y: j.y - ly * 10 }, { x: j.x + lx * 10, y: j.y + ly * 10 }], 0.35, color);
    }
    // Each port a track ends on, named inside the edge beside its own track: 14 mm in, 5 mm clockwise along the edge,
    // far nearer its track than the next lane (the 275 mm hex leaves only 11 mm beside it on the page).
    for (const port of t.ports) {
      const name = portName(port);
      if (labelled.has(name)) continue;
      labelled.add(name);
      const p = portPose(g, port);
      const along = p.heading + Math.PI / 2;
      const at = P({
        x: p.x - Math.cos(p.heading) * 14 + Math.cos(along) * 5,
        y: p.y - Math.sin(p.heading) * 14 + Math.sin(along) * 5,
      });
      text(at.x, at.y + 1.2, name, 3, { align: 'center' });
    }
  });

  let y = centre.y + edge + 10;
  for (const [i, t] of tracks.entries()) {
    shapes.push({ kind: 'poly', points: [{ x: 16, y: y - 1.2 }, { x: 28, y: y - 1.2 }], width: 0.8, color: COLORS[i % COLORS.length] });
    text(32, y, `${t.label} · expected off: ${missText(t.miss)}`, 3.2);
    y += 5;
  }
  y += 4;
  shapes.push({ kind: 'poly', points: [{ x: 16, y }, { x: 116, y }], width: 0.6, color: '#000' });
  for (let i = 0; i <= 10; i++) {
    shapes.push({ kind: 'poly', points: [{ x: 16 + 10 * i, y: y - (i % 5 ? 2 : 4) }, { x: 16 + 10 * i, y }], width: 0.3, color: '#000' });
  }
  text(120, y + 1, '100 mm: measure this before trusting the sheet', 3);
  return shapes;
}

/** The sheet as an SVG document, A3 in mm, for previews. */
export function sheetSvg(shapes: Shape[]): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const anchor = { left: 'start', center: 'middle', right: 'end' };
  const body = shapes.map((s) =>
    s.kind === 'poly'
      ? `<polyline points="${s.points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="${s.width}"${s.dash ? ` stroke-dasharray="${s.dash.join(' ')}"` : ''}/>`
      : `<text x="${s.x}" y="${s.y}" font-family="Helvetica, Arial, sans-serif" font-size="${s.size}"${s.bold ? ' font-weight="bold"' : ''} text-anchor="${anchor[s.align ?? 'left']}">${esc(s.str)}</text>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${A3.w}mm" height="${A3.h}mm" viewBox="0 0 ${A3.w} ${A3.h}"><rect width="100%" height="100%" fill="#fff"/>${body.join('')}</svg>`;
}
