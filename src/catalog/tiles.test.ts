import { describe, expect, it } from 'vitest';
import { canonicalRotation, checkCatalog, distinctRotations, mirrorAxis, mirroredTile, mirrorImage, tileAssembly, tilePorts, tileJunctions,
  tileTracks, tileType } from './tiles';
import { portKey, portPose } from '../geometry/ports';
import tileData from '../systems/katoN/tiles.json';
import { edge } from '../geometry/hex';
import { distance, deg } from '../geometry/pose';
import { rotateAssembly, samplePoints } from '../geometry/track';
import { postCentres } from '../geometry/supports';
import { KATO_N, TEST_SYSTEMS, gridOf } from '../testing/systems';
import { appSystem } from '../testing/appSystems';

const kato = appSystem(KATO_N);

// Rules every tile of a system's catalog must follow.
describe.each(TEST_SYSTEMS)('tile catalog rules, $name', (sys) => {
  const system = appSystem(sys);
  // The six corner posts are the same in every rotation (a turn maps the corners onto each other), so rotation 0 covers
  // all six. A post is a hexagon, so nothing of it lies further than its side from its centre.
  it.each(system.tiles.map((t) => [t.id, t]))('%s: track keeps clear of the level support posts in its corners', (_id, t) => {
    const posts = postCentres(gridOf(sys), sys.postSide);
    const track = samplePoints(tileAssembly(system, t, 0), 1);
    const closest = Math.min(Infinity, ...track.flatMap((p) => posts.map((c) => distance(p, c))));
    expect(closest).toBeGreaterThan(sys.postSide + sys.trackHalfWidth);
  });

  it.each(system.tiles.map((t) => [t.id, t]))('%s: every track end meets a port in all 6 rotations', (_id, t) => {
    for (let r = 0; r < 6; r++) {
      const keys = tilePorts(system, t, r).map(portKey);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it.each(system.tiles.filter((t) => t.primitives.length > 1).map((t) => [t.id, t]))(
    '%s: separate tracks never cross or crowd each other',
    (_id, t) => {
      const tracks = t.primitives.map(({ prim, rotation }) =>
        samplePoints(rotateAssembly(system.primitives.assembly(prim), deg(60 * rotation))),
      );
      for (let i = 0; i < tracks.length; i++) {
        for (let j = i + 1; j < tracks.length; j++) {
          const closest = Math.min(...tracks[i].flatMap((a) => tracks[j].map((b) => distance(a, b))));
          expect(closest).toBeGreaterThan(sys.minClearance);
        }
      }
    },
  );

  it.each(system.tiles.map((t) => [t.id, t]))(
    '%s: mirrored across any axis, has the reflected track ends',
    (_id, t) => {
      // Reflecting across the line at k × 60° sends edge e to edge 2k − e and reverses the offset direction.
      for (const rotation of [0, 1, 2, 3, 4, 5]) {
        for (const axis of [0, 1, 2]) {
          const reflected = tilePorts(system, t, rotation).map((p) => portKey({ edge: edge(2 * axis - p.edge), offset: -p.offset + 0 }));
          const m = mirroredTile(system, t.id, rotation, axis);
          expect(tilePorts(system, tileType(system, m.typeId), m.rotation).map(portKey).sort()).toEqual(reflected.sort());
        }
      }
    },
  );

  it.each(system.tiles.map((t) => [t.id, t]))('%s: mirrored twice about its own mirror axis, is back as it was', (_id, t) => {
    for (const rotation of distinctRotations(system, t)) {
      const axis = mirrorAxis(system, t.id, rotation);
      const once = mirroredTile(system, t.id, rotation, axis);
      expect(mirrorAxis(system, once.typeId, once.rotation)).toBe(axis);
      expect(mirroredTile(system, once.typeId, once.rotation, axis)).toEqual({ typeId: t.id, rotation });
    }
  });

  it('names companions that point back to each other', () => {
    for (const t of system.tiles.filter((x) => x.companionId)) {
      expect(tileType(system, t.companionId!).companionId).toBe(t.id);
    }
  });

  it.each(system.tiles.filter((t) => t.companionId).map((t) => [t.id, t]))(
    '%s: its companion is its mirror image across the tile axis (edges 0-3)',
    (_id, t) => {
      // Mirroring across the east-west axis swaps edges 1<->5 and 2<->4 and reverses the offset direction.
      const mirrored = tilePorts(system, t).map((p) => portKey({ edge: edge(6 - p.edge), offset: -p.offset + 0 }));
      expect(tilePorts(system, tileType(system, t.companionId!)).map(portKey).sort()).toEqual(mirrored.sort());
    },
  );
});

describe('tile catalog, Hex TRAK', () => {
  it('mirrors a tile with a companion to the companion, and a curve to itself turned', () => {
    expect(mirrorImage(kato, tileType(kato, 'turnout4-L'))).toEqual({ typeId: 'turnout4-R', turn: 0 });
    // The R216 curve joins edge 3 to edge 5 (a 60° turn, one edge between). Its mirror image (edge e → 6 − e)
    // joins 3 to 1, which is the same curve turned 4 × 60° clockwise (edge 3 → 1, edge 5 → 3).
    expect(tilePorts(kato, tileType(kato, 'curve-r216')).map((p) => p.edge).sort()).toEqual([3, 5]);
    expect(mirrorImage(kato, tileType(kato, 'curve-r216'))).toEqual({ typeId: 'curve-r216', turn: 4 });
  });

  it('keeps a tile in place when mirrored across its own axis, if it is its own mirror image', () => {
    expect(mirroredTile(kato, 'straight', 1, 1)).toEqual({ typeId: 'straight', rotation: 1 });
    expect(mirroredTile(kato, 'wye', 4, 4)).toEqual({ typeId: 'wye', rotation: 4 });
    expect(mirroredTile(kato, 'turnout4-L', 4, 4)).toEqual({ typeId: 'turnout4-R', rotation: 4 });
  });

  it('mirrors a turnout across its own axis and leaves a curve as it is', () => {
    expect(mirrorAxis(kato, 'turnout4-L', 4)).toBe(1); // the line at 4 × 60° is the line at 1 × 60°
    expect(mirroredTile(kato, 'turnout4-L', 4, mirrorAxis(kato, 'turnout4-L', 4))).toEqual({ typeId: 'turnout4-R', rotation: 4 });
    // A curve from edge 3 to edge 5 is symmetric about the line through the middle of edge 4 (and edge 1), at 4 × 60°.
    expect(mirrorAxis(kato, 'curve-r216', 0)).toBe(1);
    expect(mirroredTile(kato, 'curve-r216', 0, 1)).toEqual({ typeId: 'curve-r216', rotation: 0 });
  });

  it('rotating a tile rotates its ports', () => {
    expect(tilePorts(kato, tileType(kato, 'curve-r216'), 2)).toEqual([
      { edge: 5, offset: 0 },
      { edge: 1, offset: 0 },
    ]);
  });
});

describe('tracks through a tile, Hex TRAK', () => {
  const ends = (typeId: string, rotation = 0) => tileTracks(kato, tileType(kato, typeId), rotation)!.map((t) => t.ends.map(portKey));

  it('measures a straight: 248 mm from the W edge to the E edge, no curve', () => {
    const [t] = tileTracks(kato, tileType(kato, 'straight'))!;
    expect(t.ends.map(portKey)).toEqual(['3:0', '0:0']);
    expect(t.length).toBeCloseTo(248, 6);
    expect(t.minRadius).toBe(Infinity);
  });

  it('measures curves along the arc: R249 60° = 249·π/3 = 260.75 mm, R216 60° = 226.19 mm', () => {
    const [outer] = tileTracks(kato, tileType(kato, 'curve-r249'))!;
    expect(outer.length).toBeCloseTo(260.75, 2);
    expect(outer.minRadius).toBe(249);
    const [inner] = tileTracks(kato, tileType(kato, 'curve-r216'))!;
    expect(inner.length).toBeCloseTo(226.19, 2);
    expect(inner.ends.map((p) => p.edge)).toEqual([3, 5]);
  });

  it('measures an S-track as 2 × R481 15° = 2 · 481 · π/12 = 251.85 mm', () => {
    const [t] = tileTracks(kato, tileType(kato, 's-track-L'))!;
    expect(t.length).toBeCloseTo(251.85, 2);
    expect(t.minRadius).toBe(481);
  });

  it('lists each parallel track, turned with the tile', () => {
    expect(ends('straight-double')).toEqual([
      ['3:0', '0:0'],
      ['3:1', '0:-1'],
    ]);
    expect(ends('straight', 1)).toEqual([['4:0', '1:0']]);
  });

  it('samples the path from the first end to the second', () => {
    const [t] = tileTracks(kato, tileType(kato, 'curve-r249'), 2)!;
    // Real pieces end within the snap tolerance of the port, not exactly on it (about 1.2 mm off for this curve).
    const near = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) < KATO_N.snapTolerance;
    expect(near(t.path[0], portPose(gridOf(KATO_N), t.ends[0]))).toBe(true);
    expect(near(t.path[t.path.length - 1], portPose(gridOf(KATO_N), t.ends[1]))).toBe(true);
  });

  it('has no tracks at all on the scenery tile, which looks the same every way round', () => {
    const scenery = tileType(kato, 'scenery');
    expect(tileTracks(kato, scenery)).toEqual([]);
    expect(tilePorts(kato, scenery)).toEqual([]);
    expect(distinctRotations(kato, scenery)).toEqual([0]);
    expect(mirroredTile(kato, 'scenery', 0, 1)).toEqual({ typeId: 'scenery', rotation: 0 });
  });

  it('leaves junctions out of the plain tracks', () => {
    for (const id of ['turnout-compact-L', 'turnout4-L', 'wye', 'crossover-L']) {
      expect(tileTracks(kato, tileType(kato, id))).toEqual([]);
    }
    expect(tileTracks(kato, tileType(kato, 'turnout-compact-L-parallel')).map((tr) => tr.kind)).toEqual(['straight']);
    // #4 turnout + curve: the curve (R216, 60°: 216·π/3 = 226.2 mm) is the one plain track.
    const [curve, ...rest] = tileTracks(kato, tileType(kato, 'turnout4-curve-L'));
    expect(rest).toEqual([]);
    expect(curve.kind).toBe('curve60');
    expect(curve.length).toBeCloseTo((216 * Math.PI) / 3, 1);
  });

  it('lists the ends of each junction, turned with the tile', () => {
    // A turnout has three ends: one at the points, two at the frogs' side.
    expect(tileJunctions(kato, tileType(kato, 'turnout4-L')).map((ends) => ends.length)).toEqual([3]);
    expect(tileJunctions(kato, tileType(kato, 'straight'))).toEqual([]);
    // #4 turnout + curve turned by 2: the turnout runs from the W edge (3) to the E edge (0), beside the curve W → NW.
    const [ends] = tileJunctions(kato, tileType(kato, 'turnout4-curve-L'), 2);
    expect(ends.map(({ edge, offset }) => [edge, offset]).sort()).toEqual([
      [0, 0],
      [0, 1],
      [3, -1],
    ]);
  });
});

describe('rotations, Hex TRAK', () => {
  it('lists only rotations that look different', () => {
    expect(distinctRotations(kato, tileType(kato, 'straight'))).toEqual([0, 1, 2]);
    expect(distinctRotations(kato, tileType(kato, 'straight-offset'))).toEqual([0, 1, 2, 3, 4, 5]);
    expect(distinctRotations(kato, tileType(kato, 'straight-triple'))).toEqual([0, 1, 2]);
    expect(distinctRotations(kato, tileType(kato, 's-track-double-L'))).toEqual([0, 1, 2]);
    expect(distinctRotations(kato, tileType(kato, 'turnout-compact-L'))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('maps equivalent rotations to the first one', () => {
    const straight = tileType(kato, 'straight');
    expect(canonicalRotation(kato, straight, 4)).toBe(1);
    expect(canonicalRotation(kato, straight, 3)).toBe(0);
    expect(canonicalRotation(kato, straight, -1)).toBe(2); // −60° looks like 120°
    expect(canonicalRotation(kato, tileType(kato, 'turnout-compact-L'), 7)).toBe(1);
  });
});

describe('catalog check, Hex TRAK', () => {
  const ok = (over: Record<string, unknown> = {}) => ({
    id: 'a',
    name: 'A',
    primitives: [{ prim: { kind: 'straight', offset: 0 }, rotation: 0 }],
    ...over,
  });
  const problemsOf = (data: unknown) => {
    try {
      checkCatalog(kato, data);
      return '';
    } catch (e) {
      return (e as Error).message;
    }
  };

  it('accepts the real catalog and minimal valid data', () => {
    expect(checkCatalog(kato, tileData)).toHaveLength(kato.tiles.length);
    expect(problemsOf([ok()])).toBe('');
  });

  it('takes a tile with an empty list of primitives as scenery, but needs the list', () => {
    expect(problemsOf([ok({ primitives: [] })])).toBe('');
    expect(problemsOf([ok({ primitives: undefined })])).toMatch(/a: no primitives \(a scenery tile has an empty list\)/);
  });

  it("refuses categories: the palette works out a tile's tab from its tracks", () => {
    expect(problemsOf([ok({ category: 'curve' })])).toMatch(/a: tiles have no category/);
  });

  it('rejects data that is not a list of tiles', () => {
    expect(problemsOf({})).toMatch(/must be an array/);
    expect(problemsOf([{ name: 'no id' }])).toMatch(/entry 0: missing id/);
  });

  it('names the tile and the problem', () => {
    expect(problemsOf([ok(), ok()])).toMatch(/a: duplicate id/);
    expect(problemsOf([ok({ name: '' })])).toMatch(/a: missing name/);
    expect(problemsOf([ok({ primitives: 'none' })])).toMatch(/a: no primitives/);
  });

  it('checks each primitive placement', () => {
    const prim = (p: Record<string, unknown>, rotation: unknown = 0) => ok({ primitives: [{ prim: p, rotation }] });
    expect(problemsOf([prim({ kind: 'spiral' })])).toMatch(/unknown primitive kind "spiral"/);
    expect(problemsOf([prim({ kind: 'straight', offset: 0 }, 6)])).toMatch(/rotation 6 is not 0..5/);
    expect(problemsOf([prim({ kind: 'straight', offset: 2 })])).toMatch(/offset 2 is out of range/);
    expect(problemsOf([prim({ kind: 'curve60', dir: 'left', offset: 0 })])).toMatch(/dir must be "L" or "R"/);
  });

  it('derives a mirrorOf entry from its original, making them companions', () => {
    const [a, b] = checkCatalog(kato, [
      ok({ primitives: [{ prim: { kind: 'sTrack', dir: 'L', offset: -1 }, rotation: 1 }] }),
      { id: 'b', name: 'B', mirrorOf: 'a' },
    ]);
    expect(a.companionId).toBe('b');
    expect(b).toEqual({
      id: 'b',
      name: 'B',
      primitives: [{ prim: { kind: 'sTrack', dir: 'R', offset: 1 }, rotation: 5 }],
      companionId: 'a',
      mirrored: true,
    });
    expect(a.mirrored).toBeUndefined();
  });

  it('checks mirrorOf entries', () => {
    const mirror = (id: string, of: string, over: Record<string, unknown> = {}) => ({ id, name: id, mirrorOf: of, ...over });
    expect(problemsOf([ok(), mirror('b', 'x')])).toMatch(/b: mirrorOf "x" doesn't exist/);
    expect(problemsOf([ok(), mirror('b', 'a'), mirror('c', 'b')])).toMatch(/c: mirrorOf "b" is itself a mirror/);
    expect(problemsOf([ok(), mirror('b', 'a'), mirror('c', 'a')])).toMatch(/c: "a" is already mirrored by another tile/);
    expect(problemsOf([ok(), mirror('b', 'a', { primitives: [] })])).toMatch(/b: a mirrorOf entry takes its primitives/);
    expect(problemsOf([ok({ companionId: 'b' })])).toMatch(/a: companionId is derived from mirrorOf/);
  });

  it('reports every problem at once', () => {
    const message = problemsOf([ok({ category: 'x' }), ok({ id: 'b', name: '' })]);
    expect(message).toMatch(/a: tiles have no category/);
    expect(message).toMatch(/b: missing name/);
  });
});

