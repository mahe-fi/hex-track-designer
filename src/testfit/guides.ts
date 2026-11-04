// The flex-track bending guides of a kit, built from the parametric OpenSCAD model in models/curve-guide/ (model.scad
// and its presets in meta.yaml), so the kit's guides are the tiles' guides. The model is read, not run: its default
// values and the presets' parameters go into a mesh made here with the same shape. Sizes in mm, angles in degrees.

/** The model's parameters (see model.scad). */
export interface GuideParams {
  radius: number;
  angle: number;
  straight_before: number;
  straight_after: number;
  hand: 'left' | 'right';
  roadbed: number;
  play: number;
  wall: number;
  base: number;
  wall_height: number;
}

/** A preset of the model: its name (as the parts list names the guide) and the parameters it sets. */
export interface GuidePreset {
  name: string;
  params: Partial<GuideParams>;
}

const value = (raw: string): number | string => (/^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw.replace(/^"(.*)"$/, '$1'));

/** The model's default parameters, from its `name = value; // …` lines. */
export function scadDefaults(scad: string): GuideParams {
  const params: Record<string, number | string> = {};
  for (const [, name, raw] of scad.matchAll(/^(\w+)\s*=\s*("[^"]*"|-?\d+(?:\.\d+)?)\s*;/gm)) params[name] = value(raw);
  return params as unknown as GuideParams;
}

/** The presets in meta.yaml: `- name: …` followed by `params: { key: value, … }`. */
export function parsePresets(yaml: string): GuidePreset[] {
  return [...yaml.matchAll(/^\s*- name: (.+)\n\s*params: \{([^}]*)\}/gm)].map(([, name, body]) => ({
    name: name.trim(),
    params: Object.fromEntries(
      body
        .split(',')
        .map((kv) => kv.split(':').map((s) => s.trim()))
        .filter(([k]) => k)
        .map(([k, v]) => [k, value(v)]),
    ) as Partial<GuideParams>,
  }));
}

/** A preset's file name in a kit, e.g. "curve-guide-s43.3-r165.5-left.stl" for "S43.3 + R165.5 60°, left". */
export function guideFileName(preset: GuidePreset): string {
  const slug = preset.name
    .toLowerCase()
    .replace(/ 60°/g, '')
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-|-$/g, '');
  return `curve-guide-${slug}.stl`;
}

type V3 = [number, number, number];

/** A triangle mesh, outward-facing, with its volume and size. */
export interface Mesh {
  triangles: [V3, V3, V3][];
  /** mm³ */
  volume: number;
  /** Bounding box, x × y × z, in mm. */
  size: V3;
}

/**
 * The guide as model.scad builds it: the channel's cross-section (a base plate with a wall either side of the roadbed)
 * swept along the track's centreline: `straight_before` along +y ending at (radius, 0), then the curve anticlockwise
 * about the origin, then `straight_after`; mirrored in x for a right-hand guide.
 */
export function guideMesh(p: GuideParams): Mesh {
  const inner = p.roadbed + p.play;
  const outer = inner + 2 * p.wall;
  const top = p.base + p.wall_height;
  // The cross-section, x across the track (+ to the right of travel, outwards on the curve), z up. Points on the base
  // plate's top edge are repeated where the walls stand, so the cap triangles share edges with the sides.
  const profile: [number, number][] = [
    [-outer / 2, 0], [outer / 2, 0], [outer / 2, p.base], [outer / 2, top], [inner / 2, top],
    [inner / 2, p.base], [-inner / 2, p.base], [-inner / 2, top], [-outer / 2, top], [-outer / 2, p.base],
  ];
  const caps = [[0, 1, 2], [0, 2, 5], [0, 5, 6], [0, 6, 9], [5, 2, 3], [5, 3, 4], [9, 6, 7], [9, 7, 8]];

  // Poses along the centreline: position and the direction to the right of travel.
  const poses: { x: number; y: number; rx: number; ry: number }[] = [];
  if (p.straight_before > 0) poses.push({ x: p.radius, y: -p.straight_before, rx: 1, ry: 0 });
  const n = Math.max(2, Math.ceil((p.radius * p.angle * Math.PI) / 180 / 1.5));
  for (let i = 0; i <= n; i++) {
    const t = (p.angle * i * Math.PI) / 180 / n;
    poses.push({ x: p.radius * Math.cos(t), y: p.radius * Math.sin(t), rx: Math.cos(t), ry: Math.sin(t) });
  }
  if (p.straight_after > 0) {
    const t = (p.angle * Math.PI) / 180;
    const end = poses[poses.length - 1];
    poses.push({ x: end.x - Math.sin(t) * p.straight_after, y: end.y + Math.cos(t) * p.straight_after, rx: end.rx, ry: end.ry });
  }
  const flip = p.hand === 'right' ? -1 : 1;
  const rings = poses.map((q) => profile.map(([across, z]): V3 => [flip * (q.x + q.rx * across), q.y + q.ry * across, z]));

  let tris: [V3, V3, V3][] = [];
  for (let i = 0; i + 1 < rings.length; i++) {
    for (let k = 0; k < profile.length; k++) {
      const k1 = (k + 1) % profile.length;
      const [a, b, c, d] = [rings[i][k], rings[i][k1], rings[i + 1][k1], rings[i + 1][k]];
      tris.push([a, b, c], [a, c, d]);
    }
  }
  const last = rings.length - 1;
  for (const [i, j, k] of caps) {
    tris.push([rings[0][k], rings[0][j], rings[0][i]]);
    tris.push([rings[last][i], rings[last][j], rings[last][k]]);
  }
  const signed = (t: [V3, V3, V3]) => {
    const [a, b, c] = t;
    return (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  };
  let volume = tris.reduce((v, t) => v + signed(t), 0);
  if (volume < 0) {
    tris = tris.map(([a, b, c]) => [a, c, b]);
    volume = -volume;
  }
  const all = tris.flat();
  const extent = (i: 0 | 1 | 2) => Math.max(...all.map((v) => v[i])) - Math.min(...all.map((v) => v[i]));
  return { triangles: tris, volume, size: [extent(0), extent(1), extent(2)] };
}

/** The mesh as an ASCII STL file named `name`. */
export function meshStl(name: string, mesh: Mesh): string {
  const f = (v: number) => v.toFixed(4);
  const lines = [`solid ${name}`];
  for (const [a, b, c] of mesh.triangles) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nrm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const len = Math.hypot(nrm[0], nrm[1], nrm[2]) || 1;
    lines.push(`  facet normal ${nrm.map((x) => f(x / len)).join(' ')}`, '    outer loop');
    for (const v of [a, b, c]) lines.push(`      vertex ${v.map(f).join(' ')}`);
    lines.push('    endloop', '  endfacet');
  }
  lines.push(`endsolid ${name}`);
  return lines.join('\n') + '\n';
}
