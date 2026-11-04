import { KATO_N } from './katoN';
import { ROKUHAN_Z } from './rokuhanZ';
import { ROKUHAN_Z_L } from './rokuhanZL';
import type { TrackSystem } from './types';

/** Every track system the planner knows. */
export const TRACK_SYSTEMS: readonly TrackSystem[] = [KATO_N, ROKUHAN_Z, ROKUHAN_Z_L];

/** The track system with this id, or undefined. */
export function findTrackSystem(id: string): TrackSystem | undefined {
  return TRACK_SYSTEMS.find((s) => s.id === id);
}
