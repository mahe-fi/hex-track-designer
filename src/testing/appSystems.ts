import { findTrackSystem } from '../systems';
import type { TrackSystem } from '../systems/types';
import type { TestSystem } from './systems';

// Kept apart from systems.ts, which holds only reference figures and so can be loaded without the app (e2e helpers).

/** The app's track system for a reference entry, to test it; its figures are checked against the entry separately. */
export function appSystem(s: TestSystem): TrackSystem {
  const system = findTrackSystem(s.id);
  if (!system) throw new Error(`The app has no track system "${s.id}"`);
  return system;
}
