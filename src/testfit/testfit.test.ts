import { describe, expect, it } from 'vitest';
import metaYaml from '../../models/curve-guide/meta.yaml?raw';
import modelScad from '../../models/curve-guide/model.scad?raw';
import { tileAssembly } from '../catalog/tiles';
import { findSystem } from '../systems';
import type { LayoutSystem } from '../systems/types';
import { MARGIN, pageOf, sheetShapes, textWidth, wrapText } from './drawing';
import { guideFileName, guideMesh, parsePresets, scadDefaults, type GuideParams } from './guides';
import { KITS, missText, portName, sheetTracks, type Kit } from './sheets';
import { EISHINDO_T, KATO_N, ROKUHAN_Z, ROKUHAN_Z_L } from '../testing/systems';

const kit = (id: string) => KITS.find((k) => k.id === id)!;
const systemOf = (k: Kit): LayoutSystem => findSystem(k.systemId)!;
const misses = (k: Kit, sheetId: string) => sheetTracks(systemOf(k), k.sheets.find((s) => s.id === sheetId)!).map((t) => t.miss);

describe('test-fit kits', () => {
  it('has one kit per hex system, in a folder named after the hex system', () => {
    expect(KITS.map((k) => [k.id, k.systemId])).toEqual([
      ['z-hex-track-275', ROKUHAN_Z_L.id],
      ['z-hex-track-220', ROKUHAN_Z.id],
      ['hex-trak', KATO_N.id],
      ['t-hex-track-180', EISHINDO_T.id],
    ]);
  });

  it('expects the Hex TRAK fits of the research: #6 turnout 2.3 mm, compact turnout 2.0, wide S and curves 1.2', () => {
    // docs/research/README.md: the #6 turnout 2.3 mm off, the wide S 1.2 mm; the curves R216 / R249 1.2 mm.
    const kato = kit('hex-trak');
    const round = (xs: number[]) => xs.map((x) => Math.round(x * 10) / 10);
    expect(round(misses(kato, 'K1'))).toEqual([2.3, 0]); // #6 turnout, straight
    expect(round(misses(kato, 'K2'))).toEqual([2, 0]); // compact turnout, straight
    expect(round(misses(kato, 'K3'))).toEqual([1.2, 1.2]); // wide S, curve
    for (const s of kato.sheets) for (const m of misses(kato, s.id)) expect(m).toBeLessThanOrEqual(KATO_N.snapTolerance);
  });

  it.each(KITS.flatMap((k) => k.sheets.map((s) => [k.id, s.id, s] as const)))('%s sheet %s: every track end lands on a port', (id, _sheet, s) => {
    const system = systemOf(kit(id));
    for (const t of sheetTracks(system, s)) {
      expect(t.ports.length).toBeGreaterThanOrEqual(2);
      expect(t.miss).toBeLessThanOrEqual(system.grid.snapTolerance);
    }
  });

  it('expects the Z Hex Track 275 fits of docs/z-hex-track.md §3: straights exact, curves 0.14 mm, S-track and turnout 0.47 mm', () => {
    // docs/research/rokuhan, findings for option A, and the hand calculations in systems/rokuhanZL/primitives.test.ts.
    const zl = kit('z-hex-track-275');
    const round = (xs: number[]) => xs.map((x) => Math.round(x * 100) / 100);
    expect(round(misses(zl, 'L1'))).toEqual([0, 0.47]); // straight, turnout
    expect(round(misses(zl, 'L2'))).toEqual([0.47, 0.14]); // S-track, lane-change curve
    expect(round(misses(zl, 'L3'))).toEqual([0.14, 0.14]); // R220, R195
    expect(round(misses(zl, 'L4'))).toEqual([0]); // double crossover
  });

  it('covers every kind of track in the Z Hex Track 275 catalog, and both curve pieces', () => {
    const zl = kit('z-hex-track-275');
    const system = systemOf(zl);
    const kinds = (tileIds: string[]) => new Set(tileIds.flatMap((id) => system.tiles.find((t) => t.id === id)!.primitives.map((p) => p.prim.kind)));
    expect(kinds(zl.sheets.map((s) => s.tileId))).toEqual(kinds(system.tiles.map((t) => t.id)));
    const pieces = new Set(zl.sheets.flatMap((s) => tileAssembly(system, system.tiles.find((t) => t.id === s.tileId)!).pieces.map((p) => p.code)));
    expect(pieces).toContain('R195-30');
    expect(pieces).toContain('R220-30');
  });

  it('expects the T Hex Track 180 fits of its primitives: straights, S-curves and turnout exact, curves 1.6, lane-change curve 0.6, crossings 1.3', () => {
    // The hand calculations in systems/eishindoT/primitives.test.ts, and docs/research/eishindo/README.md.
    const t = kit('t-hex-track-180');
    const round = (xs: number[]) => xs.map((x) => Math.round(x * 100) / 100);
    expect(round(misses(t, 'T1'))).toEqual([0, 0]); // straight, turnout
    expect(round(misses(t, 'T2'))).toEqual([1.62, 1.62]); // R145, R157.5
    expect(round(misses(t, 'T3'))).toEqual([0.58, 0]); // lane-change curve, S-curve
    expect(round(misses(t, 'T4'))).toEqual([0]); // double S-curve
    for (const id of ['T5', 'T6', 'T7']) expect(round(misses(t, id)), id).toEqual([1.3]);
  });

  it('covers every stock shape of the T Hex Track 180 catalog the issue lists, and both crossings', () => {
    const t = kit('t-hex-track-180');
    const system = systemOf(t);
    const tiles = t.sheets.map((s) => system.tiles.find((x) => x.id === s.tileId)!);
    const kinds = new Set(tiles.flatMap((x) => x.primitives.map((p) => p.prim.kind)));
    for (const k of ['straight', 'turnout', 'curve60', 'sTrack', 'sTrack2', 'laneCurveIn', 'crossing', 'crossingSwap']) expect(kinds, k).toContain(k);
    const pieces = new Set(tiles.flatMap((x) => tileAssembly(system, x).pieces.map((p) => p.code)));
    for (const code of ['X30', 'X90', 'R145-30', 'R157.5-30', 'T90L']) expect(pieces, code).toContain(code);
  });

  it('ticks every joint of a crossing tile, the near end of the second leg included', () => {
    // The 30° crossing: 4 track ends; S30 | R120-15 and R120-15 | crossing on the lead-in; the crossing | R120-15 and
    // R120-15 | S30 at each of the other three ends: 4 + 2 + 3 · 2 = 12.
    const [crossing] = sheetTracks(systemOf(kit('t-hex-track-180')), kit('t-hex-track-180').sheets[5]);
    expect(crossing.joints).toHaveLength(12);
    expect(crossing.label).toBe('Crossing 30° right, W+1, E+1, SE−1, NW−1: S30 + R120-15 + X30 + R120-15 + S30 + R120-15 + S30 + R120-15 + S30');
  });

  it('writes each track with its ports, pieces in laying order and expected fit', () => {
    const [straight, turnout] = sheetTracks(systemOf(kit('z-hex-track-275')), kit('z-hex-track-275').sheets[0]);
    expect(straight.label).toBe('Straight, W−1 → E+1: S220 + S55');
    expect(turnout.label).toBe('Turnout left, W0, E0, E−1: S55 + EP490-13L + R490-13 + S110C');
    expect([missText(straight.miss), missText(turnout.miss)]).toEqual(['exact', '0.47 mm']);
    const [flex] = sheetTracks(systemOf(kit('z-hex-track-220')), kit('z-hex-track-220').sheets[2]);
    expect(flex.label).toBe('Lane-change curve left, W0 → NE+1: R016 on guide S43.3 + R165.5 60°, left');
  });

  it('names ports as the research does', () => {
    expect([portName({ edge: 3, offset: -1 }), portName({ edge: 5, offset: 0 }), portName({ edge: 0, offset: 1 })]).toEqual(['W−1', 'NE0', 'E+1']);
  });

  it.each(KITS.flatMap((k) => k.sheets.map((s) => [k.id, s.id, s] as const)))('%s sheet %s fits on its page with 5 mm to spare, text included', (id, _sheet, s) => {
    const k = kit(id);
    const page = pageOf(k);
    for (const shape of sheetShapes(systemOf(k), k, s)) {
      let points = shape.kind === 'poly' ? shape.points : [];
      if (shape.kind === 'text') {
        // From the text's start to its end, as far as the anchor puts them.
        const w = textWidth(shape.str, shape.size);
        const left = { left: 0, center: w / 2, right: w }[shape.align ?? 'left'];
        points = [{ x: shape.x - left, y: shape.y - shape.size }, { x: shape.x - left + w, y: shape.y }];
      }
      for (const p of points) {
        expect(p.x).toBeGreaterThanOrEqual(MARGIN);
        expect(p.x).toBeLessThanOrEqual(page.w - MARGIN);
        expect(p.y).toBeGreaterThanOrEqual(MARGIN);
        expect(p.y).toBeLessThanOrEqual(page.h - MARGIN);
      }
    }
  });

  it('puts the T Hex Track 180 sheets on A4, the others on A3', () => {
    expect(KITS.map((k) => [k.id, pageOf(k)])).toEqual([
      ['z-hex-track-275', { w: 297, h: 420 }],
      ['z-hex-track-220', { w: 297, h: 420 }],
      ['hex-trak', { w: 297, h: 420 }],
      ['t-hex-track-180', { w: 210, h: 297 }],
    ]);
  });

  it('wraps text at spaces to a width, keeping a word too long for it whole', () => {
    // At 2 mm a character is taken as 1.1 mm wide: 10 mm holds 9 characters.
    expect(wrapText('aaaa bbbb cccc', 2, 10)).toEqual(['aaaa bbbb', 'cccc']);
    expect(wrapText('aaaaaaaaaaaa b', 2, 10)).toEqual(['aaaaaaaaaaaa', 'b']);
    expect(wrapText('short', 2, 10)).toEqual(['short']);
  });
});

describe('bending guides, Z Hex Track 220 kit', () => {
  const presets = parsePresets(metaYaml);
  const defaults = scadDefaults(modelScad);
  const system = systemOf(kit('z-hex-track-220'));
  /** Every guide the Rokuhan Z catalog bends flex track on, with the track it is bent to. */
  const catalogGuides = new Map(
    system.tiles.flatMap((t) => tileAssembly(system, t).pieces.flatMap((p) => (p.guide ? [[p.guide, p.routes[0]] as const] : []))),
  );

  it("reads the model's defaults: a 16 mm roadbed plus 0.4 play, 2 mm walls 2.5 tall on a 1.6 base, 60°", () => {
    // As docs/tile-design.md ("Printed curve guides") gives them.
    expect(defaults).toMatchObject({ roadbed: 16, play: 0.4, wall: 2, base: 1.6, wall_height: 2.5, angle: 60, hand: 'left' });
  });

  it('has a preset for every guide the catalog uses, and no other', () => {
    expect(presets.map((p) => p.name).sort()).toEqual([...catalogGuides.keys()].sort());
  });

  it("makes each preset the track the catalog bends on it: radius, angle and straight", () => {
    for (const preset of presets) {
      const params = { ...defaults, ...preset.params };
      const segments = catalogGuides.get(preset.name)!;
      const arc = segments.find((s) => s.kind === 'arc')!;
      const line = segments.find((s) => s.kind === 'line');
      expect(arc.kind === 'arc' && [arc.radius, Math.abs(arc.angle)]).toEqual([params.radius, params.angle]);
      expect(params.straight_before, preset.name).toBe(line?.kind === 'line' ? line.length : 0);
      expect(params.straight_after).toBe(0);
    }
  });

  it('names the files after the presets', () => {
    expect(presets.map(guideFileName)).toEqual([
      'curve-guide-r190.5.stl',
      'curve-guide-r165.5.stl',
      'curve-guide-r215.5.stl',
      'curve-guide-s43.3-r165.5-left.stl',
      'curve-guide-s43.3-r165.5-right.stl',
    ]);
  });

  const params = (p: Partial<GuideParams>): GuideParams => ({ ...defaults, ...p });

  it('builds a closed mesh of the cross-section swept along the track: R190.5 60° is 8.51 cm³', () => {
    // Cross-section by hand: the plate (16.4 + 2 · 2) × 1.6 = 32.64 mm² and two walls 2 × 2.5 = 10 mm², 42.64 mm². It is
    // symmetric about the centreline, so the volume is that times the centreline's length: 190.5 · π/3 = 199.49 mm,
    // 8506 mm³. The sampled arc is a little shorter (chords of at most 1.5 mm).
    const mesh = guideMesh(params({ radius: 190.5 }));
    expect(mesh.volume).toBeGreaterThan(8506 * 0.999);
    expect(mesh.volume).toBeLessThan(8506 * 1.0001);
    expect(mesh.size[2]).toBeCloseTo(4.1, 9);
    // Closed: every edge is used twice, once each way.
    const key = (a: number[], b: number[]) => `${a.map((v) => v.toFixed(4))}|${b.map((v) => v.toFixed(4))}`;
    const edges = new Map<string, number>();
    for (const [a, b, c] of mesh.triangles) for (const [p, q] of [[a, b], [b, c], [c, a]]) edges.set(key(p, q), (edges.get(key(p, q)) ?? 0) + 1);
    for (const [e] of edges) expect(edges.get(e.split('|').reverse().join('|')), e).toBe(1);
  });

  it('adds the straight before the curve: 42.64 × 43.3 = 1846 mm³ more, and mirrors it for the right hand', () => {
    const left = guideMesh(params({ radius: 165.5, straight_before: 43.3 }));
    const right = guideMesh(params({ radius: 165.5, straight_before: 43.3, hand: 'right' }));
    const curve = guideMesh(params({ radius: 165.5 }));
    expect(left.volume - curve.volume).toBeCloseTo(1846.3, 0);
    expect(right.volume).toBeCloseTo(left.volume, 6);
    expect(right.size).toEqual(left.size);
    const xs = (m: typeof left) => m.triangles.flat().map((v) => v[0]);
    expect(Math.max(...xs(right))).toBeCloseTo(-Math.min(...xs(left)), 6);
  });
});
