/**
 * Keys that name a tile's trackwork whatever way it is turned: each connection is a kind ('track', 'turnout L', …) and
 * the ports it joins, and a tile is the set of its connections.
 */
import { portKey, type Port } from '../../geometry/ports';

/** One connection's key: its kind and its ports, in sorted order. */
export function topologyKey(kind: string, ports: Port[]): string {
  return `${kind}|${ports.map(portKey).sort().join(',')}`;
}

/** The port turned by `r` sixths of a turn (edge numbers count clockwise). */
export const rotPort = (p: Port, r: number): Port => ({ edge: ((((p.edge + r) % 6) + 6) % 6) as Port['edge'], offset: p.offset });

/** The port mirrored across the east–west axis: edges swap north and south, and offsets change sign. */
export const mirrorPort = (p: Port): Port => ({ edge: ((6 - p.edge) % 6) as Port['edge'], offset: -p.offset + 0 });

/** The same key for every rotation of the connections: the smallest of the six. */
export function canonicalKey(items: { kind: string; ports: Port[] }[]): string {
  let best = '';
  for (let r = 0; r < 6; r++) {
    const k = items
      .map((i) => topologyKey(i.kind, i.ports.map((p) => rotPort(p, r))))
      .sort()
      .join(' + ');
    if (!best || k < best) best = k;
  }
  return best;
}

/** A tile's key, and the key of its mirror image; `mirrorKind` gives a kind's mirror-image kind (e.g. L ↔ R). */
export function tileKey(items: { kind: string; ports: Port[] }[], mirrorKind: (kind: string) => string): { key: string; mirrorKey: string } {
  return {
    key: canonicalKey(items),
    mirrorKey: canonicalKey(items.map((i) => ({ kind: mirrorKind(i.kind), ports: i.ports.map(mirrorPort) }))),
  };
}
