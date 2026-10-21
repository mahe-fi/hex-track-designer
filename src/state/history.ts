/**
 * Undo history: earlier versions of a value (`past`, oldest first) and versions that were undone (`future`,
 * the next one to redo last). The current value is kept elsewhere; it moves between the two stacks.
 */
export interface History<T> {
  past: T[];
  future: T[];
}

/** How many steps can be undone. Older steps are forgotten. */
export const HISTORY_LIMIT = 200;

export function emptyHistory<T>(): History<T> {
  return { past: [], future: [] };
}

/** Remember `previous` as an undo step after a change. A new change makes the undone steps unreachable, so they go. */
export function record<T>(history: History<T>, previous: T, limit = HISTORY_LIMIT): History<T> {
  return { past: [...history.past, previous].slice(-limit), future: [] };
}

/** Step back: returns the value to show and the new history, or null when there is nothing to undo. */
export function undo<T>(history: History<T>, current: T): { value: T; history: History<T> } | null {
  if (history.past.length === 0) return null;
  return {
    value: history.past[history.past.length - 1],
    history: { past: history.past.slice(0, -1), future: [...history.future, current] },
  };
}

/** Step forward again after an undo: returns the value to show and the new history, or null when there is nothing to redo. */
export function redo<T>(history: History<T>, current: T): { value: T; history: History<T> } | null {
  if (history.future.length === 0) return null;
  return {
    value: history.future[history.future.length - 1],
    history: { past: [...history.past, current], future: history.future.slice(0, -1) },
  };
}
