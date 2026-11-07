import type { Page } from '@playwright/test';
import { clickHex, expect, hexOnScreen, openWithLayout, placeTile, saved, test } from './helpers';

const straight = (id: string, q: number, r: number, level = 0) => ({ id, typeId: 'straight', q, r, rotation: 0, level });
const levels = async (page: Page) => (await saved(page)).tiles.map((t) => [t.id, t.q, t.r, t.level]);
const levelButton = (page: Page, level: number) => page.getByRole('group', { name: 'Level' }).getByRole('button', { name: `Level ${level}` });

test('places tiles on the active level, one above the other without overlapping', async ({ page }) => {
  await openWithLayout(page, { tiles: [straight('a', 0, 0), straight('b', 1, 0)] });
  await expect(levelButton(page, 0)).toHaveAttribute('aria-pressed', 'true');

  await levelButton(page, 1).click();
  await placeTile(page, 'Straight', 0, 0);
  await placeTile(page, 'Straight', 1, 1);
  const tiles = (await saved(page)).tiles;
  expect(tiles.map((t) => [t.q, t.r, t.level])).toEqual([
    [0, 0, 0],
    [1, 0, 0],
    [0, 0, 1],
    [1, 1, 1],
  ]);
  await expect(page.locator('g.placed.overlapping')).toHaveCount(0);
  await expect(page.locator('g.placed.level-1')).toHaveCount(2);
  // The tile over (0,0) has a see-through base and no shadow, so the track below shows; the other casts a shadow.
  await expect(page.locator('g.placed.above')).toHaveCount(1);
  await expect(page.locator('path.level-shadow')).toHaveCount(1);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: 'test-results/levels.png' });
});

test('clicks pick the active level where both have a tile, and Page Up / Page Down move the selection', async ({ page }) => {
  await openWithLayout(page, { tiles: [straight('a', 0, 0), straight('up', 0, 0, 1), straight('b', 1, 0)] });

  // Level 0 is active: the click on (0,0) selects a, under the level 1 tile, and R turns it.
  await clickHex(page, 0, 0);
  await page.keyboard.press('r');
  expect((await saved(page)).tiles.find((t) => t.id === 'a')!.rotation).toBe(1);

  // L switches to level 1, where the same click picks the upper tile.
  await page.keyboard.press('l');
  await expect(levelButton(page, 1)).toHaveAttribute('aria-pressed', 'true');
  await clickHex(page, 0, 0);
  await page.keyboard.press('Delete');
  expect(await levels(page)).toEqual([
    ['b', 1, 0, 0],
    ['a', 0, 0, 0],
  ]);

  // A level 0 tile with nothing above it is still picked by a click; Page Up lifts it and makes level 1 active.
  await levelButton(page, 0).click();
  await clickHex(page, 1, 0);
  await page.keyboard.press('PageUp');
  expect((await levels(page)).find(([id]) => id === 'b')).toEqual(['b', 1, 0, 1]);
  await expect(levelButton(page, 1)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('PageDown');
  expect((await levels(page)).find(([id]) => id === 'b')).toEqual(['b', 1, 0, 0]);
});

test('moves a tile up a level from the context menu', async ({ page }) => {
  await openWithLayout(page, { tiles: [straight('a', 0, 0)] });
  const p = await hexOnScreen(page, 0, 0);
  await page.mouse.click(p.x, p.y, { button: 'right' });
  await expect(page.getByRole('menuitem', { name: /^Down a level/ })).toBeDisabled();
  await page.getByRole('menuitem', { name: /^Up a level/ }).click();
  expect(await levels(page)).toEqual([['a', 0, 0, 1]]);
});

test('counts the posts raised tiles stand on, and flags one with nothing under it', async ({ page }) => {
  await openWithLayout(page, { tiles: [straight('a', 0, 0), straight('up', 0, 0, 1), straight('alone', 3, 0, 1)] });
  const panel = page.getByRole('complementary', { name: 'Parts list' });
  await expect(panel).toContainText('12 hexagonal posts, 48 mm high with 8 mm sides');
  await expect(panel).toContainText('1 raised tile has no tile under it');
  await expect(page.locator('.status')).toContainText('1 raised with nothing under');
  await panel.screenshot({ path: 'test-results/level-supports.png' });
});

test("offers Train Trax UK's MDF modules instead of printed tiles, a raised tile as a Double-Height Module", async ({ page }) => {
  // a lies under up; b and c stand alone: 2 Standard Modules (1 pack of 3, 1 spare) and 1 Double-Height Module.
  await openWithLayout(page, { tiles: [straight('a', 0, 0), straight('b', 1, 0), straight('c', 2, 0), straight('up', 0, 0, 1)] });
  const section = page.getByRole('complementary', { name: 'Parts list' }).locator('section', {
    has: page.getByRole('heading', { name: 'Train Trax UK MDF modules, instead of printed tiles' }),
  });
  await expect(section).toContainText('Standard Modules: 1 pack of 3 for 2, 1 spare.');
  await expect(section).toContainText('Double-Height Modules: 1, one per raised tile');
  await expect(section).toContainText('could be an Embankment Module instead');
  await section.screenshot({ path: 'test-results/modules.png' });
});
