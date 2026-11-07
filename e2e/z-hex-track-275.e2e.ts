import { expect, newLayout, openApp, placeTile, saved, test } from './helpers';
import { ROKUHAN_Z_L } from '../src/testing/systems';

test('starts a Z Hex Track 275 layout, places a curve and lists its stock pieces and tile joints', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'New' }).click();
  await expect(page.getByRole('menuitem', { name: /Z Hex Track 275/ })).toContainText('Z scale · Rokuhan');
  await page.getByRole('button', { name: 'New' }).click();

  await newLayout(page, 'Z Hex Track 275');
  await expect(page.getByTitle(/this layout is built with/)).toHaveText('Z Hex Track 275 · Rokuhan');
  expect((await saved(page)).system).toBe('rokuhan-z-l');
  // Stock track only: no flex tiles, so no switch for them.
  await expect(page.getByRole('navigation', { name: 'Tile palette' }).getByText('Flex track')).toHaveCount(0);

  // A straight and a curve, side by side: the curve's west end meets the straight's east end.
  await placeTile(page, 'Straight', 0, 0, ROKUHAN_Z_L);
  await page.getByRole('tab', { name: /Curve/ }).click();
  await placeTile(page, 'Curve R195', 1, 0, ROKUHAN_Z_L);
  expect((await saved(page)).tiles.map((t) => [t.typeId, t.q, t.r])).toEqual([
    ['straight', 0, 0],
    ['curve-r195', 1, 0],
  ]);

  // Straight: S220 + S55. Curve: 2 × S25 + 2 × R195-30°.
  const parts = page.getByRole('complementary', { name: 'Parts list' });
  const packs = parts.getByRole('table', { name: 'Packs to buy' });
  await expect(packs.getByRole('row', { name: /Straight 220 mm/ })).toContainText('R009');
  await expect(packs.getByRole('row', { name: /Straight 55 mm/ })).toContainText('R024');
  await expect(packs.getByRole('row', { name: /Straight 25 mm/ })).toContainText('R030');
  await expect(packs.getByRole('row', { name: /Curve R195 30°/ })).toContainText('R032');
  await expect(packs.getByRole('row')).toHaveCount(5); // the header and four packs
  await expect(parts.getByText(/bend the flex track/)).toHaveCount(0);
  await expect(parts.getByText(/^1 joint between tiles/)).toBeVisible();
  await page.screenshot({ path: 'test-results/z-hex-track-275-layout.png' });
});
