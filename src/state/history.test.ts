import { describe, expect, it } from 'vitest';
import { emptyHistory, record, redo, undo, type History } from './history';

/** Make changes a → b → c → ..., recording each previous value, as the editor does. */
function changes(values: string[], limit?: number): { current: string; history: History<string> } {
  let history = emptyHistory<string>();
  for (let i = 1; i < values.length; i++) history = record(history, values[i - 1], limit);
  return { current: values[values.length - 1], history };
}

describe('undo history', () => {
  it('has nothing to undo or redo when empty', () => {
    expect(undo(emptyHistory(), 'a')).toBeNull();
    expect(redo(emptyHistory(), 'a')).toBeNull();
  });

  it('undoes changes newest first, then redoes them in order', () => {
    let { current, history } = changes(['a', 'b', 'c']);
    const seen: string[] = [];
    for (let step = undo(history, current); step; step = undo(history, current)) {
      ({ value: current, history } = step);
      seen.push(current);
    }
    expect(seen).toEqual(['b', 'a']);
    for (let step = redo(history, current); step; step = redo(history, current)) {
      ({ value: current, history } = step);
      seen.push(current);
    }
    expect(seen).toEqual(['b', 'a', 'b', 'c']);
  });

  it('forgets the undone steps when a new change is made', () => {
    const { current, history } = changes(['a', 'b', 'c']);
    const step = undo(history, current)!; // back to b
    const after = record(step.history, step.value); // b → d
    expect(after).toEqual({ past: ['a', 'b'], future: [] });
    expect(redo(after, 'd')).toBeNull();
  });

  it('keeps only the newest steps beyond the limit', () => {
    const { history } = changes(['a', 'b', 'c', 'd', 'e'], 3);
    expect(history.past).toEqual(['b', 'c', 'd']);
  });

  it('leaves the history it was given unchanged', () => {
    const { current, history } = changes(['a', 'b']);
    undo(history, current);
    record(history, current);
    expect(history).toEqual({ past: ['a'], future: [] });
  });
});
