import { expect, it } from 'vitest';

// Fails on purpose: a test pull request checking that the main ruleset blocks merging when CI fails. Never merged.
it('fails, so that the ruleset must refuse the merge', () => {
  expect(1).toBe(2);
});
