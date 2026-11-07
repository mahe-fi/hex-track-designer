import { describe, expect, it } from 'vitest';
import { layoutBounds, layoutSvg, tileDrawing } from './drawing';
import { tileType } from '../catalog/tiles';
import { TEST_SYSTEMS, gridOf, KATO_N, ROKUHAN_Z } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const system = appSystem(KATO_N);

const tile = (id: string, typeId: string, q: number, r: number, rotation = 0, level = 0) => ({ id, typeId, q, r, rotation, level });

// Hex geometry: one hex is the across-flats wide and two edges (corner to corner) tall; each row down adds 1.5 edges
// and shifts half a hex. For Hex TRAK: 248 mm wide, 2 × 143.18 = 286.37 mm tall, rows 214.77 mm apart.
describe.each(TEST_SYSTEMS)('layout bounds, $name', (sys) => {
  const half = sys.acrossFlats / 2;

  it('covers one hex: the across-flats wide, two edges tall', () => {
    const b = layoutBounds(gridOf(sys), [{ q: 0, r: 0 }])!;
    expect(b.minX).toBeCloseTo(-half, 6);
    expect(b.maxX).toBeCloseTo(half, 6);
    expect(b.minY).toBeCloseTo(-sys.hexEdge, 1);
    expect(b.maxY).toBeCloseTo(sys.hexEdge, 1);
  });

  it('grows one across-flats per hex along a row', () => {
    const b = layoutBounds(gridOf(sys), [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 }])!;
    expect(b.maxX - b.minX).toBeCloseTo(3 * sys.acrossFlats, 6);
    expect(b.maxY - b.minY).toBeCloseTo(2 * sys.hexEdge, 1);
  });

  it('grows 1.5 edges per row, shifted half a hex', () => {
    // (0,1) sits SE of (0,0): its centre is half a hex east and 1.5 edges down.
    const b = layoutBounds(gridOf(sys), [{ q: 0, r: 0 }, { q: 0, r: 1 }])!;
    expect(b.minX).toBeCloseTo(-half, 6);
    expect(b.maxX).toBeCloseTo(sys.acrossFlats, 6);
    expect(b.maxY - b.minY).toBeCloseTo(3.5 * sys.hexEdge, 1);
  });

  it('has no bounds without hexes', () => {
    expect(layoutBounds(gridOf(sys), [])).toBeNull();
  });
});

describe('layout drawing, Hex TRAK', () => {
  it('sizes the drawing to the tiles plus a 2 mm margin, in mm', () => {
    const drawing = layoutSvg(system, [tile('a', 'straight', 0, 0), tile('b', 'straight', 1, 0)])!;
    expect(drawing.width).toBeCloseTo(496 + 4, 6);
    expect(drawing.height).toBeCloseTo(286.37 + 4, 2);
    expect(drawing.svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="-126 -145.18 500 290.37" width="500mm" height="290.37mm">/);
  });

  it('draws each tile at its hex, with its track as bed and rail', () => {
    const { svg } = layoutSvg(system, [tile('a', 'straight', 0, 0), tile('b', 'straight', 1, 0)])!;
    // A straight runs from the W edge midpoint to the E one, 124 mm either side of the centre.
    expect(svg.match(/<g transform/g)).toHaveLength(2);
    expect(svg).toContain('<g transform="translate(0 0)">');
    expect(svg).toContain('<g transform="translate(248 0)">');
    expect(svg.match(/<path d="M-124 0 L124 0"/g)).toHaveLength(4);
  });

  it('draws level 1 over level 0, tinted, whatever the list order', () => {
    // The PDF's level colours in docs/palette.md: near-white for level 0, blue for level 1.
    const { svg } = layoutSvg(system, [tile('up', 'straight', 0, 0, 0, 1), tile('down', 'straight', 0, 0)])!;
    const ground = svg.indexOf('fill="#fbfaf6"');
    const upper = svg.indexOf('fill="#c8d9ef"');
    expect(ground).toBeGreaterThan(-1);
    expect(upper).toBeGreaterThan(ground);
  });

  it('makes the base of a tile over another see-through, but not of a level 1 tile with nothing below', () => {
    const { svg } = layoutSvg(system, [tile('down', 'straight', 0, 0), tile('up', 'straight', 0, 0, 0, 1), tile('alone', 'straight', 1, 0, 0, 1)])!;
    expect(svg.match(/fill-opacity="0.45"/g)).toHaveLength(1);
    expect(svg).toMatch(/<g transform="translate\(0 0\)"><path d="[^"]+" fill="#c8d9ef"[^>]*fill-opacity="0.45"\/>/);
  });

  it('labels the tiles it is given labels for, e.g. ramp tile numbers', () => {
    const { svg } = layoutSvg(system, [tile('a', 'straight', 0, 0), tile('b', 'straight', 1, 0)], new Map([['b', 'A1']]))!;
    expect(svg.match(/<text/g)).toHaveLength(1);
    expect(svg).toMatch(/<g transform="translate\(248 0\)">.*<text y="-40"[^>]*>A1<\/text><\/g>/);
  });

    it('follows the tile rotation', () => {
    // Turned twice (120°), a straight runs from the NE edge midpoint to the SW one.
    const { svg } = layoutSvg(system, [tile('a', 'straight', 0, 0, 2)])!;
    expect(svg).toContain('d="M62 -107.39 L-62 107.39"');
  });

  it('marks the joints between pieces, but not at the hex edges', () => {
    // The compact turnout's straight route is S29 + EP150-45 + S62 + S33 from the W edge (x = -124),
    // so pieces meet at x = -95, 29 and 91; a tick is 8 mm either side of the track.
    const { svg } = layoutSvg(system, [tile('a', 'turnout-compact-L', 0, 0)])!;
    for (const x of [-95, 29, 91]) expect(svg).toContain(`<path d="M${x} -8 L${x} 8"`);
    expect(svg).not.toContain('<path d="M-124 -8 L-124 8"');
  });

  it('draws nothing for an empty layout', () => {
    expect(layoutSvg(system, [])).toBeNull();
  });
});

describe('tile drawing, Z Hex Track 220', () => {
  const rokuhan = appSystem(ROKUHAN_Z);

  it('marks the printed curves as flex track, and stock track not', () => {
    // A turnout (two routes, stock), its R490-13° return and cut straight, and a printed R190.5 curve on the other lane.
    const { tracks, flex } = tileDrawing(rokuhan, tileType(rokuhan, 'turnout-curve-L'));
    expect(flex).toHaveLength(tracks.length);
    expect(flex).toEqual([true, false, false, false, false]);
    expect(tileDrawing(rokuhan, tileType(rokuhan, 'straight')).flex).toEqual([false]);
  });
});
