import { clickHex, dragTile, expect, hexOnScreen, openWithLayout, savedTiles, test } from './helpers';
import type { Page } from '@playwright/test';

const curve = (id: string, q: number, r: number) => ({ id, typeId: 'curve-r216', q, r, rotation: 0 });
/** Three curves in a row at (0,0), (1,0), (2,0), and a straight below the first at (0,1). */
const tiles = [curve('a', 0, 0), curve('b', 1, 0), curve('c', 2, 0), { id: 's', typeId: 'straight', q: 0, r: 1, rotation: 0 }];
const positions = async (page: Page) => (await savedTiles(page)).map((t) => [t.q, t.r, t.rotation]);

/** Drag the mouse between two points in screen pixels, in small steps. */
async function drawBox(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, shift = false) {
  if (shift) await page.keyboard.down('Shift');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  if (shift) await page.keyboard.up('Shift');
}

test('switches between the select and pan tools with the toolbar and V / H', async ({ page }) => {
  await openWithLayout(page, { tiles });
  const select = page.getByRole('button', { name: 'Select tool' });
  const pan = page.getByRole('button', { name: 'Pan tool' });
  await expect(pan).toHaveAttribute('aria-pressed', 'true');
  await select.click();
  await expect(select).toHaveAttribute('aria-pressed', 'true');
  await expect(pan).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('h');
  await expect(pan).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('v');
  await expect(select).toHaveAttribute('aria-pressed', 'true');
});

test('draws a box with the select tool, then moves the boxed tiles together', async ({ page }) => {
  await openWithLayout(page, { tiles });
  await page.keyboard.press('v');
  // A box from the empty hex north-west of a to just past b's centre: holds a's and b's centres, not c's or the straight's.
  const start = await hexOnScreen(page, -1, -1);
  const b = await hexOnScreen(page, 1, 0);
  await drawBox(page, start, { x: b.x + 20, y: b.y + 20 });
  await expect(page.locator('.status')).toContainText('2 selected');
  await expect(page.locator('path.selection')).toHaveCount(2);

  await dragTile(page, [1, 0], [1, -1]); // b one hex to the north-east; a comes along
  expect(await positions(page)).toEqual([
    [0, -1, 0],
    [1, -1, 0],
    [2, 0, 0],
    [0, 1, 0],
  ]);
});

test('pans instead of selecting with the pan tool', async ({ page }) => {
  await openWithLayout(page, { tiles });
  const before = await hexOnScreen(page, 0, 0);
  const empty = await hexOnScreen(page, -2, -1);
  await drawBox(page, empty, { x: empty.x + 100, y: empty.y + 50 });
  const after = await hexOnScreen(page, 0, 0);
  expect(Math.round(after.x - before.x)).toBe(100);
  await expect(page.locator('path.selection')).toHaveCount(0);
});

test('adds and removes tiles with Shift-click and Shift-box, and clears with Escape', async ({ page }) => {
  await openWithLayout(page, { tiles });
  await clickHex(page, 0, 0);
  await page.keyboard.down('Shift');
  await clickHex(page, 2, 0);
  await clickHex(page, 0, 1);
  await clickHex(page, 0, 1); // and out again
  await page.keyboard.up('Shift');
  await expect(page.locator('.status')).toContainText('2 selected');

  await page.keyboard.press('v');
  const b = await hexOnScreen(page, 1, 0);
  await drawBox(page, { x: b.x - 20, y: b.y - 20 }, { x: b.x + 20, y: b.y + 20 }, true);
  await expect(page.locator('.status')).toContainText('3 selected');

  await page.keyboard.press('Escape');
  await expect(page.locator('path.selection')).toHaveCount(0);
});

test('a click on one tile of a selection selects just that tile', async ({ page }) => {
  await openWithLayout(page, { tiles });
  await page.keyboard.press('Control+a');
  await expect(page.locator('.status')).toContainText('4 selected');
  await clickHex(page, 1, 0);
  await expect(page.locator('path.selection')).toHaveCount(1);
});

test('rotates, copies and deletes the selection as a group, with undo', async ({ page }) => {
  await openWithLayout(page, { tiles });
  await clickHex(page, 0, 0);
  await page.keyboard.down('Shift');
  await clickHex(page, 1, 0);
  await clickHex(page, 2, 0);
  await page.keyboard.up('Shift');

  // The row turns about its middle tile b: a goes north-west of b, c south-east.
  await page.keyboard.press('r');
  expect(await positions(page)).toEqual([
    [1, -1, 1],
    [1, 0, 1],
    [1, 1, 1],
    [0, 1, 0],
  ]);

  await dragTile(page, [1, 0], [-1, 0], true); // Alt-drag copies the group: to (-1,-1), (-1,0), (-1,1)
  expect(await savedTiles(page)).toHaveLength(7);
  await expect(page.locator('.status')).toContainText('3 selected'); // the copies

  await page.keyboard.press('Delete');
  expect(await savedTiles(page)).toHaveLength(4);
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  expect(await positions(page)).toEqual([
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [0, 1, 0],
  ]);
});

test('says so when the selection has no room to turn', async ({ page }) => {
  await openWithLayout(page, { tiles });
  await clickHex(page, 0, 0);
  await page.keyboard.down('Shift');
  await clickHex(page, 1, 0);
  await page.keyboard.up('Shift');
  await page.keyboard.press('r'); // b would turn onto the straight at (0,1)
  await expect(page.getByText("The selection can't turn here")).toBeVisible();
});
