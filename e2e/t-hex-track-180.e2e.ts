import { expect, newLayout, openApp, placeTile, saved, test } from './helpers';
import { EISHINDO_T } from '../src/testing/systems';

test('starts a T Hex Track 180 layout, places a curve and lists its Eishindo packs, with no joint parts', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'New' }).click();
  await expect(page.getByRole('menuitem', { name: /T Hex Track 180/ })).toContainText('T scale · Eishindo');
  await page.getByRole('button', { name: 'New' }).click();

  await newLayout(page, 'T Hex Track 180');
  await expect(page.getByTitle(/this layout is built with/)).toHaveText('T Hex Track 180 · Eishindo');
  expect((await saved(page)).system).toBe('eishindo-t');

  // A straight and a curve, side by side: the curve's west end meets the straight's east end.
  await placeTile(page, 'Straight', 0, 0, EISHINDO_T);
  await page.getByRole('tab', { name: /Curve/ }).click();
  await placeTile(page, 'Curve R157.5', 1, 0, EISHINDO_T);
  expect((await saved(page)).tiles.map((t) => [t.typeId, t.q, t.r])).toEqual([
    ['straight', 0, 0],
    ['t006', 1, 0],
  ]);

  // Straight: S120 + S60. Curve: 2 × R157.5-30°. Eishindo track joins with its own joiners: no joint parts.
  const parts = page.getByRole('complementary', { name: 'Parts list' });
  const packs = parts.getByRole('table', { name: 'Packs to buy' });
  await expect(packs.getByRole('row', { name: /Straight 120 mm/ })).toContainText('R-023');
  await expect(packs.getByRole('row', { name: /Straight 60 mm/ })).toContainText('R-003');
  await expect(packs.getByRole('row', { name: /Curve R157.5 30°/ })).toContainText('R-025');
  await expect(packs.getByRole('row')).toHaveCount(4); // the header and three packs
  await expect(parts.getByText(/joints? between tiles/)).toHaveCount(0);
  await page.screenshot({ path: 'test-results/t-hex-track-180-layout.png' });
});

test('places a T Hex Track 180 crossing tile and lists the crossing with its lead-in pieces', async ({ page }) => {
  await openApp(page);
  await newLayout(page, 'T Hex Track 180');
  await page.getByRole('tab', { name: /Crossing/ }).click();
  await placeTile(page, 'Crossing 30°', 0, 0, EISHINDO_T);
  expect((await saved(page)).tiles.map((t) => t.typeId)).toEqual(['t259']);

  // The 30° crossing, with S30 + R120-15° on each of its four ends: one pack each of the crossing, R120-15 (4) and S30 (4).
  const packs = page.getByRole('complementary', { name: 'Parts list' }).getByRole('table', { name: 'Packs to buy' });
  await expect(packs.getByRole('row', { name: /30° crossing/ })).toContainText('R-029');
  await expect(packs.getByRole('row', { name: /Curve R120 15°/ })).toContainText('R-013');
  await expect(packs.getByRole('row', { name: /Straight 30 mm/ })).toContainText('R-012');
  await expect(packs.getByRole('row')).toHaveCount(4); // the header and three packs
});
