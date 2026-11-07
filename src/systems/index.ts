import { KATO_N } from './katoN';
import { ROKUHAN_Z } from './rokuhanZ';
import { ROKUHAN_Z_L } from './rokuhanZL';
import type { LayoutSystem } from './types';

/** Every layout system the planner knows. */
export const SYSTEMS: readonly LayoutSystem[] = [KATO_N, ROKUHAN_Z, ROKUHAN_Z_L];

/** The layout system with this id, or undefined. */
export function findSystem(id: string): LayoutSystem | undefined {
  return SYSTEMS.find((s) => s.id === id);
}
