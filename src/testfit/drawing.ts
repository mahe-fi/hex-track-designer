import { EDGES } from '../geometry/hex';
import { portPose } from '../geometry/ports';
import type { Point } from '../geometry/pose';
import { systemName, type LayoutSystem } from '../systems/types';
import { missText, portName, sheetTracks, type Kit, type KitSheet } from './sheets';

// A kit sheet as a list of shapes on a portrait page (A3 or A4, as the kit says), in page mm (y down), for the script to
// render as PDF and SVG.

/** A page's size in mm, portrait. */
export interface Page {
  w: number;
  h: number;
}

/** A3 portrait, in mm. */
export const A3: Page = { w: 297, h: 420 };
/** A4 portrait, in mm. */
export const A4: Page = { w: 210, h: 297 };

/** The page a kit's sheets are drawn on. */
export const pageOf = (kit: Kit): Page => (kit.paper === 'A4' ? A4 : A3);

/** Space between the page edge and anything drawn on it, in mm, kept clear of printers' margins. */
export const MARGIN = 5;

/**
 * About how wide `str` is set in Helvetica at `size` mm, a little over: 0.55 of the size per character, as Helvetica's
 * letters and digits average about half an em.
 */
export const textWidth = (str: string, size: number) => str.length * size * 0.55;

/** `str` broken at spaces into lines no wider than `width` mm at `size` mm (a single word longer than that stays whole). */
export function wrapText(str: string, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of str.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, size) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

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
 * The shapes of one sheet of `kit`, for `system`, on the kit's page: title and instructions, the hex outline, a tick at
 * every lane of every edge, each track's centreline in colour with its roadbed as a dashed band and a tick at every
 * joint, the ports the tracks end on, a legend with each track's pieces and expected fit, and a 100 mm bar to check the
 * print scale. Lines too long for the page are wrapped.
 */
export function sheetShapes(system: LayoutSystem, kit: Kit, sheet: KitSheet): Shape[] {
  const shapes: Shape[] = [];
  const page = pageOf(kit);
  const g = system.grid;
  const edge = g.acrossFlats / Math.sqrt(3);
  const P = (p: Point): Point => ({ x: centre.x + p.x, y: centre.y + p.y });
  const poly = (points: Point[], width: number, color: string, dash?: number[]) =>
    shapes.push({ kind: 'poly', points: points.map(P), width, color, ...(dash ? { dash } : {}) });
  const text = (x: number, y: number, str: string, size = 3.4, extra: Partial<Extract<Shape, { kind: 'text' }>> = {}) =>
    shapes.push({ kind: 'text', x, y, str, size, ...extra });

  /** Text from `x` to the page's right margin, wrapped; returns the y of its last line. */
  const paragraph = (x: number, y: number, str: string, size: number, gap: number, extra: Partial<Extract<Shape, { kind: 'text' }>> = {}) => {
    const lines = wrapText(str, size, page.w - MARGIN - x);
    lines.forEach((line, i) => text(x, y + i * gap, line, size, extra));
    return y + (lines.length - 1) * gap;
  };

  // The header; on A3 three lines, the hex's top corner at 36 mm, 10 mm below the last.
  let top = paragraph(14, 14, `Test fit · ${systemName(system)} · sheet ${sheet.id}: ${sheet.checks}`, 5.2, 6.5, { bold: true });
  top = paragraph(14, top + 7, `Print at 100% (actual size) on ${kit.paper} portrait, and check the 100 mm bar. Record the results in test-fit/${kit.id}/README.md.`, 3, 4.5);
  top = paragraph(
    14,
    top + 5,
    `Hex ${g.acrossFlats} mm across the flats, edge ${edge.toFixed(1)} mm · lanes ${g.laneSpacing} mm apart · ` +
      `grey band: ${kit.roadbed} mm roadbed · ticks across the track: piece joints and track ends`,
    3,
    4.5,
  );
  const centre = { x: page.w / 2, y: top + 10 + edge };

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
      poly(offsetLine(line, kit.roadbed / 2), 0.25, '#999', [1.5, 1]);
      poly(offsetLine(line, -kit.roadbed / 2), 0.25, '#999', [1.5, 1]);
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
    y = paragraph(32, y, `${t.label} · expected off: ${missText(t.miss)}`, 3.2, 4.5) + 5;
  }
  y += 4;
  shapes.push({ kind: 'poly', points: [{ x: 16, y }, { x: 116, y }], width: 0.6, color: '#000' });
  for (let i = 0; i <= 10; i++) {
    shapes.push({ kind: 'poly', points: [{ x: 16 + 10 * i, y: y - (i % 5 ? 2 : 4) }, { x: 16 + 10 * i, y }], width: 0.3, color: '#000' });
  }
  text(120, y + 1, '100 mm: measure this before trusting the sheet', 3);
  return shapes;
}

/** The sheet as an SVG document, `page` in mm, for previews. */
export function sheetSvg(shapes: Shape[], page: Page): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const anchor = { left: 'start', center: 'middle', right: 'end' };
  const body = shapes.map((s) =>
    s.kind === 'poly'
      ? `<polyline points="${s.points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="${s.width}"${s.dash ? ` stroke-dasharray="${s.dash.join(' ')}"` : ''}/>`
      : `<text x="${s.x}" y="${s.y}" font-family="Helvetica, Arial, sans-serif" font-size="${s.size}"${s.bold ? ' font-weight="bold"' : ''} text-anchor="${anchor[s.align ?? 'left']}">${esc(s.str)}</text>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${page.w}mm" height="${page.h}mm" viewBox="0 0 ${page.w} ${page.h}"><rect width="100%" height="100%" fill="#fff"/>${body.join('')}</svg>`;
}
