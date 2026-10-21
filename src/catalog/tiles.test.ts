import { describe, expect, it } from 'vitest';
import { canonicalRotation, checkCatalog, distinctRotations, MAX_TILES_PER_TAB, paletteTabs, TILE_CATEGORIES, nextRotation, TILE_TYPES, tilePorts, tileType } from './tiles';
import { portKey } from '../geometry/ports';
import tileData from './tiles.json';
import { edge } from '../geometry/hex';
import { distance, deg } from '../geometry/pose';
import { primitiveAssembly } from '../geometry/primitives';
import { rotateAssembly, samplePoints } from '../geometry/track';

/** Tracks of different primitives on one tile must stay this far apart (centre to centre). */
const MIN_CLEARANCE = 30;

describe('tile catalog', () => {
  it.each(TILE_TYPES.map((t) => [t.id, t]))('%s: every track end meets a port in all 6 rotations', (_id, t) => {
    for (let r = 0; r < 6; r++) {
      const keys = tilePorts(t, r).map(portKey);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it.each(TILE_TYPES.filter((t) => t.primitives.length > 1).map((t) => [t.id, t]))(
    '%s: separate tracks never cross or crowd each other',
    (_id, t) => {
      const tracks = t.primitives.map(({ prim, rotation }) =>
        samplePoints(rotateAssembly(primitiveAssembly(prim), deg(60 * rotation))),
      );
      for (let i = 0; i < tracks.length; i++) {
        for (let j = i + 1; j < tracks.length; j++) {
          const closest = Math.min(...tracks[i].flatMap((a) => tracks[j].map((b) => distance(a, b))));
          expect(closest).toBeGreaterThan(MIN_CLEARANCE);
        }
      }
    },
  );

  it('names companions that point back to each other', () => {
    for (const t of TILE_TYPES.filter((x) => x.companionId)) {
      expect(tileType(t.companionId!).companionId).toBe(t.id);
    }
  });

  it.each(TILE_TYPES.filter((t) => t.companionId).map((t) => [t.id, t]))(
    '%s: its companion is its mirror image across the tile axis (edges 0-3)',
    (_id, t) => {
      // Mirroring across the east-west axis swaps edges 1<->5 and 2<->4 and reverses the offset direction.
      const mirrored = tilePorts(t).map((p) => portKey({ edge: edge(6 - p.edge), offset: -p.offset + 0 }));
      expect(tilePorts(tileType(t.companionId!)).map(portKey).sort()).toEqual(mirrored.sort());
    },
  );

  it('rotating a tile rotates its ports', () => {
    expect(tilePorts(tileType('curve-r216'), 2)).toEqual([
      { edge: 5, offset: 0 },
      { edge: 1, offset: 0 },
    ]);
  });
});

describe('rotations', () => {
  it('lists only rotations that look different', () => {
    expect(distinctRotations(tileType('straight'))).toEqual([0, 1, 2]);
    expect(distinctRotations(tileType('straight-offset'))).toEqual([0, 1, 2, 3, 4, 5]);
    expect(distinctRotations(tileType('straight-triple'))).toEqual([0, 1, 2]);
    expect(distinctRotations(tileType('s-track-double-L'))).toEqual([0, 1, 2]);
    expect(distinctRotations(tileType('turnout-compact-L'))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('maps equivalent rotations to the first one and steps between distinct ones', () => {
    const straight = tileType('straight');
    expect(canonicalRotation(straight, 4)).toBe(1);
    expect(nextRotation(straight, 2)).toBe(0);
    expect(nextRotation(straight, 0, -1)).toBe(2);
    expect(nextRotation(straight, 5)).toBe(0); // 5 looks like 2
  });
});

describe('catalog check', () => {
  const ok = (over: Record<string, unknown> = {}) => ({
    id: 'a',
    name: 'A',
    category: 'straight',
    primitives: [{ prim: { kind: 'straight', offset: 0 }, rotation: 0 }],
    ...over,
  });
  const problemsOf = (data: unknown) => {
    try {
      checkCatalog(data);
      return '';
    } catch (e) {
      return (e as Error).message;
    }
  };

  it('accepts the real catalog and minimal valid data', () => {
    expect(checkCatalog(tileData)).toHaveLength(TILE_TYPES.length);
    expect(problemsOf([ok()])).toBe('');
  });

  it('rejects data that is not a list of tiles', () => {
    expect(problemsOf({})).toMatch(/must be an array/);
    expect(problemsOf([{ name: 'no id' }])).toMatch(/entry 0: missing id/);
  });

  it('names the tile and the problem', () => {
    expect(problemsOf([ok(), ok()])).toMatch(/a: duplicate id/);
    expect(problemsOf([ok({ category: 'curvy' })])).toMatch(/a: unknown category "curvy"/);
    expect(problemsOf([ok({ name: '' })])).toMatch(/a: missing name/);
    expect(problemsOf([ok({ primitives: [] })])).toMatch(/a: no primitives/);
  });

  it('checks each primitive placement', () => {
    const prim = (p: Record<string, unknown>, rotation: unknown = 0) => ok({ primitives: [{ prim: p, rotation }] });
    expect(problemsOf([prim({ kind: 'spiral' })])).toMatch(/unknown primitive kind "spiral"/);
    expect(problemsOf([prim({ kind: 'straight', offset: 0 }, 6)])).toMatch(/rotation 6 is not 0..5/);
    expect(problemsOf([prim({ kind: 'straight', offset: 2 })])).toMatch(/offset 2 is out of range/);
    expect(problemsOf([prim({ kind: 'curve60', dir: 'left', offset: 0 })])).toMatch(/dir must be "L" or "R"/);
  });

  it('derives a mirrorOf entry from its original, making them companions', () => {
    const [a, b] = checkCatalog([
      ok({ primitives: [{ prim: { kind: 'sTrack', dir: 'L', offset: -1 }, rotation: 1 }] }),
      { id: 'b', name: 'B', mirrorOf: 'a' },
    ]);
    expect(a.companionId).toBe('b');
    expect(b).toEqual({
      id: 'b',
      name: 'B',
      category: 'straight',
      primitives: [{ prim: { kind: 'sTrack', dir: 'R', offset: 1 }, rotation: 5 }],
      companionId: 'a',
    });
  });

  it('checks mirrorOf entries', () => {
    const mirror = (id: string, of: string, over: Record<string, unknown> = {}) => ({ id, name: id, mirrorOf: of, ...over });
    expect(problemsOf([ok(), mirror('b', 'x')])).toMatch(/b: mirrorOf "x" doesn't exist/);
    expect(problemsOf([ok(), mirror('b', 'a'), mirror('c', 'b')])).toMatch(/c: mirrorOf "b" is itself a mirror/);
    expect(problemsOf([ok(), mirror('b', 'a'), mirror('c', 'a')])).toMatch(/c: "a" is already mirrored by another tile/);
    expect(problemsOf([ok(), mirror('b', 'a', { category: 'curve' })])).toMatch(/b: a mirrorOf entry takes its category/);
    expect(problemsOf([ok({ companionId: 'b' })])).toMatch(/a: companionId is derived from mirrorOf/);
  });

  it('reports every problem at once', () => {
    const message = problemsOf([ok({ category: 'x' }), ok({ id: 'b', name: '' })]);
    expect(message).toMatch(/a: unknown category/);
    expect(message).toMatch(/b: missing name/);
  });
});

describe('palette tabs', () => {
  const tabs = paletteTabs();

  it('shows every tile exactly once', () => {
    const shown = tabs.flatMap((tab) => tab.tiles.map((t) => t.id));
    expect(shown.sort()).toEqual(TILE_TYPES.map((t) => t.id).sort());
  });

  it('follows the category order and leaves out empty categories', () => {
    expect(tabs.map((tab) => tab.label)).toEqual(TILE_CATEGORIES.map((c) => c.label));
    const onlyCurves = paletteTabs(TILE_TYPES.filter((t) => t.category === 'curve'));
    expect(onlyCurves.map((tab) => tab.category)).toEqual(['curve']);
  });

  it.each(tabs.map((tab) => [tab.label, tab.tiles.length]))(
    'tab %s fits without scrolling (%i tiles)',
    (_label, count) => {
      expect(count).toBeLessThanOrEqual(MAX_TILES_PER_TAB);
    },
  );
});

