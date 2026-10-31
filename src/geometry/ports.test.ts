import { describe, expect, it } from 'vitest';
import { EDGES, hexToPixel, neighbor } from './hex';
import { matingPort, portPose, snapToPort } from './ports';
import { normalizeAngle } from './pose';
import { TEST_SYSTEMS, gridOf } from '../testing/systems';

describe.each(TEST_SYSTEMS)('ports, $name', (sys) => {
  const g = gridOf(sys);
  it('meets the mating port of the neighbouring tile at the same point, facing the other way', () => {
    const a = { q: 0, r: 0 };
    for (const edge of EDGES) {
      for (const offset of sys.laneOffsets) {
        const port = { edge, offset };
        const b = neighbor(a, edge);
        const pa = portPose(g, port);
        const pb = portPose(g, matingPort(port));
        const cb = hexToPixel(g, b);
        expect(pb.x + cb.x).toBeCloseTo(pa.x, 6);
        expect(pb.y + cb.y).toBeCloseTo(pa.y, 6);
        expect(Math.abs(normalizeAngle(pb.heading - pa.heading))).toBeCloseTo(Math.PI, 6);
      }
    }
  });

  it('snaps poses on a port, within tolerance', () => {
    const p = portPose(g, { edge: 2, offset: -1 });
    expect(snapToPort(g, p)).toEqual({ edge: 2, offset: -1 });
    expect(snapToPort(g, { ...p, x: p.x + 0.7 * sys.snapTolerance })).toEqual({ edge: 2, offset: -1 });
  });

  it('rejects poses off a port, facing the wrong way, or beyond the outermost lane', () => {
    // Edge 0 is vertical, so moving along y moves along the edge.
    const p = portPose(g, { edge: 0, offset: 0 });
    expect(snapToPort(g, { ...p, y: p.y + sys.laneSpacing / 2 })).toBeNull();
    expect(snapToPort(g, { ...p, heading: p.heading + 0.2 })).toBeNull();
    const outermost = Math.max(...sys.laneOffsets);
    expect(snapToPort(g, { ...p, y: p.y + (outermost + 1) * sys.laneSpacing })).toBeNull();
  });
});
