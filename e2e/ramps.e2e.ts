import type { Page } from '@playwright/test';
import { clickHex, expect, hexOnScreen, openWithLayout, saved, test } from './helpers';
import { ROKUHAN_Z } from '../src/testing/systems';

const straight = (id: string, q: number, level = 0) => ({ id, typeId: 'straight', q, r: 0, rotation: 0, level });
/** Ground straight at (−1,0), four straights (0..3, 0) to become the ramp, and a level 1 straight at (4,0). */
const tiles = [straight('ground', -1), straight('s0', 0), straight('s1', 1), straight('s2', 2), straight('s3', 3), straight('upper', 4, 1)];
const status = (page: Page) => page.locator('.status');

async function selectChain(page: Page) {
  await clickHex(page, 0, 0);
  await page.keyboard.down('Shift');
  for (const q of [1, 2, 3]) await clickHex(page, q, 0);
  await page.keyboard.up('Shift');
}

async function menu(page: Page, q: number, item: RegExp) {
  const p = await hexOnScreen(page, q, 0);
  await page.mouse.click(p.x, p.y, { button: 'right' });
  await page.getByRole('menuitem', { name: item }).click();
}

test('makes a ramp from a chain, showing heights and steep grades, and joining the levels', async ({ page }) => {
  await openWithLayout(page, { tiles });
  // Before: s3 faces the level 1 tile, so both are open there, as are the far ends of ground and upper.
  await expect(status(page)).toContainText('4 open ends');
  await selectChain(page);
  await menu(page, 1, /^Make ramp/);

  expect((await saved(page)).ramps).toEqual([{ id: expect.any(String), tileIds: ['s0', 's1', 's2', 's3'] }]);
  // Four tiles climb 15 mm each: 15 ÷ 248 = 6.0%, above the 5% limit.
  await expect(status(page)).toContainText('4 steep ramp tiles');
  await expect(status(page)).toContainText('2 open ends'); // only the far ends of ground and upper
  await expect(page.getByText('A 0 mm')).toBeVisible();
  await expect(page.getByText('A 60 mm')).toBeVisible();
  await expect(page.getByRole('application').getByText('⚠ 6.0%')).toHaveCount(4);
  await expect(page.getByRole('application').getByText('A4', { exact: true })).toBeVisible(); // selected: tiles numbered
  await page.screenshot({ path: 'test-results/ramp.png' });

  // The parts panel lists each ramp tile: a base tile and a spacer with its base and top height (15 mm a tile).
  const panel = page.getByRole('complementary', { name: 'Parts list' });
  await expect(panel).toContainText('4 ramp tiles');
  const table = panel.getByRole('table', { name: /Ramp A/ });
  await expect(table.locator('tbody tr')).toHaveCount(4);
  await expect(table.locator('tbody tr').nth(1)).toHaveText(/A2\s*Straight 248 mm\s*15 mm\s*30 mm/);
  await panel.screenshot({ path: 'test-results/ramp-parts.png' });

  // The PDF, with the ramp parts and numbered ramp tiles, is made without errors.
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'PDF' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);

  // A higher limit clears the warning.
  const limit = page.getByRole('spinbutton', { name: /Warn above this grade/ });
  await limit.fill('7');
  await limit.press('Enter');
  expect((await saved(page)).gradeLimit).toBe(7);
  await expect(status(page)).not.toContainText('steep');
  await expect(page.getByRole('application').getByText('6.0%')).toHaveCount(4);
});

test('marks a ramp broken when a tile is deleted, and Remove ramp clears it', async ({ page }) => {
  await openWithLayout(page, { tiles, ramps: [{ id: 'r', tileIds: ['s0', 's1', 's2', 's3'] }] });
  await clickHex(page, 2, 0);
  await page.keyboard.press('Delete');
  await expect(status(page)).toContainText('1 broken ramp');
  await expect(page.locator('path.ramp-broken')).toHaveCount(3);
  await menu(page, 1, /^Remove ramp/);
  expect((await saved(page)).ramps).toEqual([]);
  await expect(status(page)).not.toContainText('broken');
});

test('marks a tile on the level above a ramp red', async ({ page }) => {
  await openWithLayout(page, {
    tiles: [...tiles, { id: 'over', typeId: 'straight', q: 1, r: 0, rotation: 0, level: 1 }],
    ramps: [{ id: 'r', tileIds: ['s0', 's1', 's2', 's3'] }],
  });
  await expect(page.locator('g.placed.overlapping')).toHaveCount(1);
  await expect(status(page)).toContainText('1 overlapping');
});

test('makes a ramp that curls round a hex and climbs over its own start', async ({ page }) => {
  // The user's layout of 2026-10-24: a straight, four R216 curves and a straight round the empty hex (−2,−2), from a
  // level 0 straight at (−1,−1) up to the level 1 straight above it. The two ramp straights border each other.
  const t = (id: string, typeId: string, q: number, r: number, rotation: number, level = 0) => ({ id, typeId, q, r, rotation, level });
  await openWithLayout(page, {
    tiles: [
      t('a', 'straight', -2, -1, 0),
      t('c1', 'curve-r216', -3, -1, 1),
      t('c2', 'curve-r216', -3, -2, 2),
      t('c3', 'curve-r216', -2, -3, 3),
      t('c4', 'curve-r216', -1, -3, 4),
      t('b', 'straight', -1, -2, 1),
      t('ground', 'straight', -1, -1, 0),
      t('upper', 'straight', -1, -1, 1, 1),
    ],
  });
  await page.getByRole('button', { name: 'Fit' }).click();
  const at = async (q: number, r: number) => hexOnScreen(page, q, r);
  const first = await at(-2, -1);
  await page.mouse.click(first.x, first.y);
  await page.keyboard.down('Shift');
  for (const [q, r] of [[-3, -1], [-3, -2], [-2, -3], [-1, -3], [-1, -2]]) {
    const p = await at(q, r);
    await page.mouse.click(p.x, p.y);
  }
  await page.keyboard.up('Shift');
  const p = await at(-3, -2);
  await page.mouse.click(p.x, p.y, { button: 'right' });
  await page.getByRole('menuitem', { name: /^Make ramp/ }).click();

  expect((await saved(page)).ramps?.[0].tileIds).toEqual(['a', 'c1', 'c2', 'c3', 'c4', 'b']);
  await expect(page.locator('.notice')).toHaveCount(0);
  // The ramp joins both levels: only the far ends of the ground and upper straights are open.
  await expect(status(page)).toContainText('2 open ends');
  await expect(status(page)).not.toContainText('mismatch');
  await page.screenshot({ path: 'test-results/ramp-loop.png' });
});

test('makes a ramp down from level 1, tinted by height and without the level 1 shadow', async ({ page }) => {
  // Level 1: upper (−1,0) and the chain (0..3, 0); ground (4,0) on level 0.
  const up = (id: string, q: number) => ({ id, typeId: 'straight', q, r: 0, rotation: 0, level: 1 });
  await openWithLayout(page, { tiles: [up('upper', -1), up('s0', 0), up('s1', 1), up('s2', 2), up('s3', 3), straight('ground', 4)] });
  await page.keyboard.press('l'); // clicks prefer level 1 (no level 0 tiles under these anyway)
  await selectChain(page);
  await menu(page, 1, /^Make ramp/);

  expect((await saved(page)).ramps?.[0].tileIds).toEqual(['s3', 's2', 's1', 's0']); // low end at the level 0 tile
  await expect(page.getByText('A 0 mm')).toBeVisible();
  await expect(page.getByText('A 60 mm')).toBeVisible();
  await expect(status(page)).toContainText('2 open ends');
  await expect(page.locator('path.level-shadow')).toHaveCount(1); // only the plain level 1 tile
  await page.mouse.click(5, 300); // away from the canvas, so the selection outline doesn't hide the tints
  await page.screenshot({ path: 'test-results/ramp-down.png' });
});

test('climbs the straight of a straight + curve tile while its curve stays level', async ({ page }) => {
  // The tile at (0,0): a curve W0 → NE0 and a straight W−1 → E+1. West: a level 0 double straight meeting both. East:
  // a level 1 R249 curve meeting the straight. North-east: a level 0 straight meeting the curve.
  const t = (id: string, typeId: string, q: number, r: number, rotation: number, level: number) => ({ id, typeId, q, r, rotation, level });
  await openWithLayout(page, {
    tiles: [
      t('west', 'straight-double', -1, 0, 3, 0),
      t('x', 'curve-r216-outer-straight-L', 0, 0, 0, 0),
      t('east', 'curve-r249', 1, 0, 0, 1),
      t('ne', 'straight', 1, -1, 2, 0),
    ],
  });
  await clickHex(page, 0, 0);
  await menu(page, 0, /^Make ramp/);
  expect((await saved(page)).ramps).toEqual([{ id: expect.any(String), tileIds: ['x'] }]);
  // Everything joins up: only the far ends of the west, east and north-east tiles are open, and nothing mismatches.
  await expect(status(page)).toContainText('4 open ends');
  await expect(status(page)).not.toContainText('mismatch');
  await expect(status(page)).not.toContainText('broken');
  await page.screenshot({ path: 'test-results/ramp-mixed.png' });
  // One spacer, under the straight.
  const table = page.getByRole('complementary', { name: 'Parts list' }).getByRole('table', { name: /Ramp A/ });
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await expect(table.locator('tbody tr').first()).toHaveText(/A1\s*Straight 248 mm\s*0 mm\s*60 mm/);
});

test('makes the way back down a U-turn a second ramp over the double track the first one starts on (Z Hex Track 220)', async ({ page }) => {
  // The user's layout of 2026-11-01: ramp A climbs the lower lane to a level 1 U-turn; the upper lane comes back down.
  const t = (id: string, typeId: string, q: number, r: number, rotation: number, level: number) => ({ id, typeId, q, r, rotation, level });
  await openWithLayout(page, {
    version: 3,
    system: 'rokuhan-z',
    tiles: [
      t('start', 'straight-outer-lanes', -3, 0, 0, 0),
      t('both', 'straight-outer-lanes', -2, 0, 0, 0),
      t('split', 'z023', -1, 0, 0, 0),
      t('up1', 'curve-r215', 0, -1, 3, 0),
      t('low1', 'curve-r215', -1, 1, 1, 0),
      t('low2', 'straight-offset', 0, 1, 3, 0),
      t('up2', 'straight-offset', 1, -1, 0, 0),
      t('up3', 'straight-offset', 2, -1, 0, 0),
      t('low3', 'straight-offset', 1, 1, 3, 0),
      t('u1', 'curve-r215', 2, 1, 0, 1),
      t('u2', 'curve-r215', 3, -1, 4, 1),
      t('u3', 'curve-r215', 3, 0, 5, 1),
    ],
    ramps: [{ id: 'a', tileIds: ['both', 'split', 'low1', 'low2', 'low3'] }],
    gradeLimit: 4,
  } as never);
  const click = async (q: number, r: number, button: 'left' | 'right' = 'left') => {
    const p = await hexOnScreen(page, q, r, ROKUHAN_Z);
    await page.mouse.click(p.x, p.y, { button });
  };
  await click(-2, 0);
  await page.keyboard.down('Shift');
  for (const [q, r] of [[-1, 0], [0, -1], [1, -1], [2, -1]]) await click(q, r);
  await page.keyboard.up('Shift');
  await click(1, -1, 'right');
  await page.getByRole('menuitem', { name: /^Make ramp/ }).click();

  expect((await saved(page)).ramps).toEqual([
    { id: 'a', tileIds: ['both', 'split', 'low1', 'low2', 'low3'] },
    { id: expect.any(String), tileIds: ['both', 'split', 'up1', 'up2', 'up3'] },
  ]);
  await expect(status(page)).not.toContainText('broken');
  await expect(status(page)).not.toContainText('mismatch');
  await expect(status(page)).toContainText('2 open ends'); // the start straight's far ends
  await page.getByRole('application').screenshot({ path: 'test-results/ramp-shared.png' });
  // The shared tiles stand on ramp A's base tiles: 8 base tiles for 10 ramp tiles.
  const panel = page.getByRole('complementary', { name: 'Parts list' });
  await expect(panel).toContainText('8 base tiles (scenery tiles) and 10 spacers');
  await expect(panel.getByRole('table', { name: /Ramp B/ })).toContainText('B1 (on A1)');
});

test('makes a ramp over a turnout + curve tile, climbing the curve and keeping the turnout level', async ({ page }) => {
  // The user's layout of 2026-11-05: a level 0 double S-track, then a #4 turnout + curve tile whose curve climbs on
  // through two R216 curves to a level 1 straight; the turnout stays on level 0.
  const tile = (id: string, typeId: string, q: number, r: number, rotation: number, level = 0) => ({ id, typeId, q, r, rotation, level });
  await openWithLayout(page, {
    tiles: [
      tile('west', 's-track-double-R', -2, -2, 0),
      tile('x', 'turnout4-curve-L', -1, -2, 2),
      tile('c1', 'curve-r216', 0, -3, 3),
      tile('c2', 'curve-r216', 1, -3, 4),
      tile('upper', 'straight', 1, -2, 1, 1),
    ],
  });
  await page.getByRole('button', { name: 'Fit' }).click(); // the tiles lie north of the hex the view starts on
  await clickHex(page, -1, -2);
  await page.keyboard.down('Shift');
  await clickHex(page, 0, -3);
  await clickHex(page, 1, -3);
  await page.keyboard.up('Shift');
  const p = await hexOnScreen(page, 0, -3);
  await page.mouse.click(p.x, p.y, { button: 'right' });
  await page.getByRole('menuitem', { name: /^Make ramp/ }).click();

  expect((await saved(page)).ramps).toEqual([{ id: expect.any(String), tileIds: ['x', 'c1', 'c2'] }]);
  await expect(page.getByText('A 0 mm')).toBeVisible();
  await expect(page.getByText('A 60 mm')).toBeVisible();
  await page.screenshot({ path: 'test-results/ramp-turnout.png' });
});

test('makes a way back down over the double curve another ramp starts on, climbing its other lane (Hex TRAK)', async ({ page }) => {
  // The user's layout of 2026-11-05: ramp A climbs the outer lane of the double curve at (−4,−1) east to level 1; ramp B
  // comes back down from level 1 over three double straights and the double curve at (−4,0) to the inner lane of A's
  // first tile, where it runs on into A's level lane.
  const tile = (id: string, typeId: string, q: number, r: number, rotation: number, level = 0) => ({ id, typeId, q, r, rotation, level });
  await openWithLayout(page, {
    tiles: [
      tile('d1', 'curve-double', -4, 0, 1),
      tile('a1', 'curve-double', -4, -1, 2),
      tile('a2', 'curve-double', -3, -2, 3),
      tile('a3', 's-track-double-R', -2, -2, 0),
      tile('a4', 'turnout4-curve-L', -1, -2, 2),
      tile('a5', 'curve-r216', 0, -3, 3),
      tile('a6', 'curve-r216', 1, -3, 4),
      tile('top', 'straight', 1, -2, 1, 1),
      tile('top2', 'curve-r216', 1, -1, 5, 1),
      tile('top3', 'curve-r216', 0, 0, 0, 1),
      tile('d2', 'straight-double', -3, 0, 3),
      tile('d3', 'straight-double', -2, 0, 3),
      tile('d4', 'straight-double', -1, 0, 3),
      tile('low', 'straight-offset', 0, 0, 3),
    ],
    ramps: [{ id: 'a', tileIds: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'] }],
  });
  await page.getByRole('button', { name: 'Fit' }).click();
  await clickHex(page, -4, -1);
  await page.keyboard.down('Shift');
  for (const [q, r] of [[-4, 0], [-3, 0], [-2, 0], [-1, 0]]) await clickHex(page, q, r);
  await page.keyboard.up('Shift');
  const p = await hexOnScreen(page, -2, 0);
  await page.mouse.click(p.x, p.y, { button: 'right' });
  await page.getByRole('menuitem', { name: /^Make ramp/ }).click();

  expect((await saved(page)).ramps).toEqual([
    { id: 'a', tileIds: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'] },
    { id: expect.any(String), tileIds: ['a1', 'd1', 'd2', 'd3', 'd4'] },
  ]);
  await expect(page.getByText('B 0 mm')).toBeVisible();
  await expect(page.getByText('B 60 mm')).toBeVisible();
  await page.screenshot({ path: 'test-results/ramp-back-down.png' });
});
