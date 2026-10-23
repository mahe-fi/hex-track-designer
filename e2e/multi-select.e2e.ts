import type { Page } from '@playwright/test';
import { clickHex, dragTile, expect, hexOnScreen, openWithLayout, saved, savedTiles, test } from './helpers';

const curve = (id: string, q: number, r: number) => ({ id, typeId: 'curve-r216', q, r, rotation: 0 });
/**
 * Three curves in a row at (0,0), (1,0), (2,0); a straight at (0,1), bordering the first two;
 * and a straight at (3,-2), bordering none of them.
 */
const tiles = [
  curve('a', 0, 0),
  curve('b', 1, 0),
  curve('c', 2, 0),
  { id: 's', typeId: 'straight', q: 0, r: 1, rotation: 0 },
  { id: 'far', typeId: 'straight', q: 3, r: -2, rotation: 0 },
];
const positions = async (page: Page) => (await savedTiles(page)).map((t) => [t.q, t.r, t.rotation]);
/** [q, r, rotation] of each saved tile by id. Moved tiles go to the end of the list (drawn on top), so the order changes. */
const byId = async (page: Page) => Object.fromEntries((await saved(page)).tiles.map((t) => [t.id, [t.q, t.r, t.rotation]]));
const status = (page: Page) => page.locator('.status');
const outlines = (page: Page) => page.locator('path.selection');

/** Shift-click each hex in turn. */
async function shiftClick(page: Page, ...hexes: [number, number][]) {
  await page.keyboard.down('Shift');
  for (const [q, r] of hexes) await clickHex(page, q, r);
  await page.keyboard.up('Shift');
}

/** Right-click a hex. */
async function rightClick(page: Page, q: number, r: number) {
  const p = await hexOnScreen(page, q, r);
  await page.mouse.click(p.x, p.y, { button: 'right' });
}

test('Shift-click adds bordering tiles and takes them out, keeping the selection in one piece', async ({ page }) => {
  await openWithLayout(page, { tiles });
  await clickHex(page, 0, 0);
  await shiftClick(page, [1, 0], [2, 0]);
  await expect(status(page)).toContainText('3 selected');

  await shiftClick(page, [3, -2]); // borders nothing selected: ignored
  await shiftClick(page, [1, 0]); // would leave (0,0) and (2,0) apart: ignored
  await expect(outlines(page)).toHaveCount(3);

  await shiftClick(page, [2, 0]);
  await expect(status(page)).toContainText('2 selected');
});

test('drags the whole selection by any of its tiles, and a click narrows it to one', async ({ page }) => {
  await openWithLayout(page, { tiles });
  await clickHex(page, 0, 0);
  await shiftClick(page, [1, 0]);
  await dragTile(page, [0, 0], [0, -1]); // one hex north-west, (1,0) along with it
  expect(await byId(page)).toEqual({
    a: [0, -1, 0],
    b: [1, -1, 0],
    c: [2, 0, 0],
    s: [0, 1, 0],
    far: [3, -2, 0],
  });
  await clickHex(page, 1, -1);
  await expect(outlines(page)).toHaveCount(1);
});

test('selects the connected tiles with Ctrl+A, and pans on empty space', async ({ page }) => {
  await openWithLayout(page, { tiles });
  await clickHex(page, 2, 0);
  await page.keyboard.press('Control+a');
  await expect(status(page)).toContainText('4 selected'); // not the far straight

  const before = await hexOnScreen(page, 0, 0);
  const empty = await hexOnScreen(page, -2, -1);
  await page.mouse.move(empty.x, empty.y);
  await page.mouse.down();
  await page.mouse.move(empty.x + 100, empty.y + 50, { steps: 8 });
  await page.mouse.up();
  expect(Math.round((await hexOnScreen(page, 0, 0)).x - before.x)).toBe(100);
});

test('rotates, mirrors and deletes the selection as a group, with undo', async ({ page }) => {
  // Without the straight at (0,1), so the row has room to mirror: about the middle curve, whose mirror line runs
  // through edges 4 and 1, (2,0) goes to (0,1).
  await openWithLayout(page, { tiles: tiles.filter((t) => t.id !== 's') });
  await clickHex(page, 0, 0);
  await shiftClick(page, [1, 0], [2, 0]);

  // The row turns about its middle tile (1,0): (0,0) goes north-west of it, (2,0) south-east.
  await page.keyboard.press('r');
  expect(await byId(page)).toMatchObject({
    a: [1, -1, 1],
    b: [1, 0, 1],
    c: [1, 1, 1],
  });
  await page.keyboard.press('Shift+R');

  // Mirroring the row twice gives it back.
  const row = await byId(page);
  await page.keyboard.press('f');
  expect((await byId(page)).c).toEqual([0, 1, 0]);
  await page.keyboard.press('f');
  expect(await byId(page)).toEqual(row);

  await page.keyboard.press('Delete');
  expect(await savedTiles(page)).toHaveLength(1);
  await page.keyboard.press('Control+z');
  expect(await savedTiles(page)).toHaveLength(4);
});

test('copies with Ctrl+C and pastes with Ctrl+V where the pointer is, dropping on a click', async ({ page }) => {
  await openWithLayout(page, { tiles });
  await clickHex(page, 0, 0);
  await shiftClick(page, [1, 0]);
  await page.keyboard.press('Control+c');

  const target = await hexOnScreen(page, -1, -2);
  await page.mouse.move(target.x, target.y);
  await page.keyboard.press('Control+v');
  await expect(page.locator('.ghost')).toHaveCount(2);
  await page.mouse.click(target.x, target.y);

  // The anchor is the first of the two tiles (equally near the middle): it lands under the pointer.
  expect((await positions(page)).slice(5)).toEqual([
    [-1, -2, 0],
    [0, -2, 0],
  ]);
  await expect(status(page)).toContainText('2 selected'); // the pasted copies
});

test('copies and pastes from the context menu', async ({ page }) => {
  await openWithLayout(page, { tiles });
  await rightClick(page, 2, 0);
  const menu = page.getByRole('menu', { name: 'Tile actions' });
  await expect(menu).toBeVisible();
  await expect(outlines(page)).toHaveCount(1); // right-click selected the tile
  await menu.getByRole('menuitem', { name: /^Copy/ }).click();
  await expect(menu).toBeHidden();

  await rightClick(page, 2, -2); // empty space
  await menu.getByRole('menuitem', { name: /^Paste/ }).click();
  const p = await hexOnScreen(page, 2, -2);
  await page.mouse.click(p.x, p.y);
  expect((await positions(page))[5]).toEqual([2, -2, 0]);
});

test('closes the context menu with Escape without clearing the selection', async ({ page }) => {
  await openWithLayout(page, { tiles });
  await rightClick(page, 0, 0);
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(outlines(page)).toHaveCount(1);
});

test('rotates the selection from the context menu, onto another tile if need be', async ({ page }) => {
  await openWithLayout(page, { tiles });
  await clickHex(page, 0, 0);
  await shiftClick(page, [1, 0]);
  await rightClick(page, 1, 0);
  // The pair turns about (0,0); (1,0) goes to (0,1), where the straight is, and lies on top of it in red.
  await page.getByRole('menuitem', { name: /^Rotate clockwise/ }).click();
  expect((await positions(page)).slice(-2)).toEqual([
    [0, 0, 1],
    [0, 1, 1],
  ]);
  await expect(page.locator('g.placed.overlapping')).toHaveCount(1);
  await expect(status(page)).toContainText('1 overlapping');
});
