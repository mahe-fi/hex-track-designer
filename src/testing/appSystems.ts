import { findTrackSystem } from '../systems';
import { MADE_UP_SYSTEM } from './madeUpSystem';
import type { TrackSystem } from '../systems/types';
import type { TestSystem } from './systems';

// Kept apart from systems.ts, which holds only reference figures and so can be loaded without the app (e2e helpers).

/**
 * The track system object for a reference entry, to test it: one of the app's, or the made-up test system. Its
 * figures are checked against the entry in systems.test.ts.
 */
export function appSystem(s: TestSystem): TrackSystem {
  const system = findTrackSystem(s.id) ?? [MADE_UP_SYSTEM].find((m) => m.id === s.id);
  if (!system) throw new Error(`The app has no track system "${s.id}"`);
  return system;
}
