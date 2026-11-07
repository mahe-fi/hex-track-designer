import { expect, newLayout, openApp, placeTile, saved, test } from './helpers';
import { ROKUHAN_Z } from '../src/testing/systems';

test('starts a Rokuhan Z layout and lists its flex track, bending guides and tile joints', async ({ page }) => {
  await openApp(page);
  await expect(page.getByTitle(/this layout is built with/)).toHaveText('Hex TRAK · KATO Unitrack');

  await newLayout(page, 'Z Hex Track 220');
  await expect(page.getByTitle(/this layout is built with/)).toHaveText('Z Hex Track 220 · Rokuhan');
  expect((await saved(page)).system).toBe('rokuhan-z');

  // A straight and a curve, side by side: the curve's west end meets the straight's east end.
  await placeTile(page, 'Straight', 0, 0, ROKUHAN_Z);
  await page.getByRole('tab', { name: /Curve/ }).click();
  await placeTile(page, 'Curve R190.5', 1, 0, ROKUHAN_Z);
  expect((await saved(page)).tiles.map((t) => [t.typeId, t.q, t.r])).toEqual([
    ['straight', 0, 0],
    ['curve-r190', 1, 0],
  ]);

  const parts = page.getByRole('complementary', { name: 'Parts list' });
  const packs = parts.getByRole('table', { name: 'Packs to buy' });
  await expect(packs.getByRole('row', { name: /Flexible track 330 mm/ })).toContainText('R016');
  await expect(packs.getByRole('row', { name: /Straight 220 mm/ })).toContainText('R009');
  await expect(parts.getByText('One of each, to bend the flex track on: R190.5 60° (1 flex track)')).toBeVisible();
  await expect(parts.getByText(/^1 joint between tiles/)).toBeVisible();
  await page.screenshot({ path: 'test-results/rokuhan-layout.png' });
});

test('asks before replacing a layout with tiles by a new one, and keeps it when declined', async ({ page }) => {
  await openApp(page);
  await placeTile(page, 'Straight', 0, 0);
  page.once('dialog', (d) => d.dismiss());
  await newLayout(page, 'Z Hex Track 220');
  await expect(page.getByTitle(/this layout is built with/)).toHaveText('Hex TRAK · KATO Unitrack');
  expect((await saved(page)).tiles).toHaveLength(1);
  await expect(page.getByRole('menu', { name: 'New layout' })).toBeHidden();
});
