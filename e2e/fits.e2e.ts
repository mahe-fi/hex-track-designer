import { clickHex, expect, openWithLayout, saved, savedTiles, test } from './helpers';

const straight = { id: 'a', typeId: 'straight', q: 0, r: 0, rotation: 0, level: 0 };

test('picks an empty hex beside an open track end, hides the tiles that don\'t fit there, and puts one there with a click', async ({ page }) => {
  await openWithLayout(page, { tiles: [straight] });
  const palette = page.getByRole('navigation', { name: 'Tile palette' });
  await expect(palette.getByText('Straight, offset', { exact: true })).toBeVisible();
  await clickHex(page, 1, 0);
  const fits = palette.getByRole('status');
  await expect(fits).toContainText('Fits here');
  // The usual tabs, without the tiles that don't fit: the offset straight's west ends are on the outer lanes, and
  // scenery has no track.
  await expect(palette.getByRole('tab', { name: /^Straight/ })).toBeVisible();
  await expect(palette.getByRole('tab', { name: /^Scenery/ })).toHaveCount(0);
  await expect(palette.getByText('Straight, offset', { exact: true })).toHaveCount(0);
  await page.screenshot({ path: 'test-results/fits-here.png' });

  await palette.getByText('Straight', { exact: true }).click();
  expect(await savedTiles(page)).toEqual([
    { typeId: 'straight', q: 0, r: 0, rotation: 0 },
    { typeId: 'straight', q: 1, r: 0, rotation: 0 },
  ]);
  // Placed and selected; the palette shows every tile again.
  await expect(fits).toHaveCount(0);
  await expect(palette.getByText('Straight, offset', { exact: true })).toBeVisible();
});

test('picks nothing on an empty hex with no track end facing it, and Show all goes back', async ({ page }) => {
  await openWithLayout(page, { tiles: [straight] });
  const palette = page.getByRole('navigation', { name: 'Tile palette' });
  await clickHex(page, 3, 3);
  await expect(palette.getByRole('status')).toHaveCount(0);
  await clickHex(page, -1, 0);
  await expect(palette.getByRole('status')).toContainText('Fits here');
  await palette.getByRole('button', { name: 'Show all' }).click();
  await expect(palette.getByRole('status')).toHaveCount(0);
  await expect(palette.getByRole('tab', { name: /^Scenery/ })).toBeVisible();
});

test('picks a hex for level 1 where only level 0 has a tile, and puts the fitting tile on level 1', async ({ page }) => {
  // A level 1 straight at (0,0) ends open towards (1,0), which has a level 0 straight; one under the upper tile too.
  await openWithLayout(page, {
    tiles: [
      { id: 'g0', typeId: 'straight', q: 0, r: 0, rotation: 0, level: 0 },
      { id: 'u', typeId: 'straight', q: 0, r: 0, rotation: 0, level: 1 },
      { id: 'g1', typeId: 'straight', q: 1, r: 0, rotation: 0, level: 0 },
    ],
  });
  const palette = page.getByRole('navigation', { name: 'Tile palette' });
  // On level 0 the click selects the level 0 tile there, as before: nothing to fit.
  await clickHex(page, 1, 0);
  await expect(palette.getByRole('status')).toHaveCount(0);

  await page.getByRole('group', { name: 'Level' }).getByRole('button', { name: 'Level 1' }).click();
  await clickHex(page, 1, 0);
  await expect(palette.getByRole('status')).toContainText('Fits here');
  await expect(palette.getByText('Straight, offset', { exact: true })).toHaveCount(0);
  await palette.getByText('Straight', { exact: true }).click();
  const tiles = (await saved(page)).tiles.map((t) => [t.typeId, t.q, t.r, t.level]);
  expect(tiles).toContainEqual(['straight', 1, 0, 1]);
  expect(tiles).toHaveLength(4);
});
