import { readFile } from 'node:fs/promises';
import { clickHex, dragTile, expect, openWithLayout, saved, savedTiles, test } from './helpers';

const curve = (id: string, q: number, r: number) => ({ id, typeId: 'curve-r216', q, r, rotation: 0, level: 0 });
const straight = (id: string, q: number, r: number) => ({ id, typeId: 'straight', q, r, rotation: 0, level: 0 });
const overlapping = (page: import('@playwright/test').Page) => page.locator('g.placed.overlapping');

test('drops a group onto other tiles, keeps it red on top, and clears the red once it is moved off', async ({ page }) => {
  // Two curves at (0,0) and (1,0); a straight at (3,0).
  await openWithLayout(page, { tiles: [curve('a', 0, 0), curve('b', 1, 0), straight('s', 3, 0)] });
  await clickHex(page, 0, 0);
  await page.keyboard.down('Shift');
  await clickHex(page, 1, 0);
  await page.keyboard.up('Shift');

  // a to (2,0), so b lands on the straight at (3,0).
  await dragTile(page, [0, 0], [2, 0]);
  expect(await savedTiles(page)).toEqual([
    { typeId: 'straight', q: 3, r: 0, rotation: 0 },
    { typeId: 'curve-r216', q: 2, r: 0, rotation: 0 },
    { typeId: 'curve-r216', q: 3, r: 0, rotation: 0 },
  ]);
  await expect(overlapping(page)).toHaveCount(1);
  await expect(page.locator('.status')).toContainText('1 overlapping');
  await page.screenshot({ path: 'test-results/overlap-dropped.png' });

  // The tile on top is the one picked up: drag it (with the selection) back to open space.
  await dragTile(page, [3, 0], [1, 2]);
  await expect(overlapping(page)).toHaveCount(0);
  await expect(page.locator('.status')).not.toContainText('overlapping');
  // b was under the pointer, so it comes first among the dropped tiles; a stays west of it.
  expect((await saved(page)).tiles.map((t) => [t.id, t.q, t.r])).toEqual([
    ['s', 3, 0],
    ['b', 1, 2],
    ['a', 0, 2],
  ]);
});

test('warns when exporting a layout with overlapping tiles, and saves it as it is', async ({ page }) => {
  const tiles = [straight('a', 0, 0), curve('b', 0, 0)];
  await openWithLayout(page, { tiles });
  await expect(overlapping(page)).toHaveCount(1);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  const text = await readFile(await (await download).path(), 'utf8');
  expect(JSON.parse(text).tiles).toEqual(tiles);
  await expect(page.getByText('Saved with overlapping tiles')).toBeVisible();
  await expect(page.getByText('1 tile lies on top of other tiles, or above or below a ramp (drawn red).')).toBeVisible();
});
