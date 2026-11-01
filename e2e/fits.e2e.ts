import { clickHex, expect, openWithLayout, savedTiles, test } from './helpers';

const straight = { id: 'a', typeId: 'straight', q: 0, r: 0, rotation: 0, level: 0 };

test('picks an empty hex beside an open track end, lists what fits there, and puts one there with a click', async ({ page }) => {
  await openWithLayout(page, { tiles: [straight] });
  const palette = page.getByRole('navigation', { name: 'Tile palette' });
  await clickHex(page, 1, 0);
  const fits = palette.getByRole('region', { name: 'Fits here' });
  await expect(fits).toBeVisible();
  await expect(palette.getByRole('tab')).toHaveCount(0);
  await expect(fits.getByText('Straight, offset', { exact: true })).toHaveCount(0);
  await page.screenshot({ path: 'test-results/fits-here.png' });

  await fits.getByText('Straight', { exact: true }).click();
  expect(await savedTiles(page)).toEqual([
    { typeId: 'straight', q: 0, r: 0, rotation: 0 },
    { typeId: 'straight', q: 1, r: 0, rotation: 0 },
  ]);
  // Placed and selected; the palette is back to its tabs.
  await expect(fits).toHaveCount(0);
  await expect(palette.getByRole('tab').first()).toBeVisible();
});

test('picks nothing on an empty hex with no track end facing it, and Show all goes back', async ({ page }) => {
  await openWithLayout(page, { tiles: [straight] });
  const palette = page.getByRole('navigation', { name: 'Tile palette' });
  await clickHex(page, 3, 3);
  await expect(palette.getByRole('region', { name: 'Fits here' })).toHaveCount(0);
  await clickHex(page, -1, 0);
  await palette.getByRole('button', { name: 'Show all' }).click();
  await expect(palette.getByRole('region', { name: 'Fits here' })).toHaveCount(0);
});
