import { expect, newLayout, openApp, saved, test } from './helpers';

test('filters the palette by tracks and flex track, and saves both with the layout', async ({ page }) => {
  await openApp(page);
  await newLayout(page, 'Z Hex Track 220');
  const palette = page.getByRole('navigation', { name: 'Tile palette' });
  const tabs = palette.getByRole('tab');
  await expect(tabs).toHaveText([/^Straight/, /^Curve/, /^Lane change/, /^Turnout/, /^Crossing/, /^Scenery/]);

  // One track only: the Crossing tab has no single-track tiles, so it goes.
  await palette.getByRole('button', { name: '1', exact: true }).click();
  await expect(palette.getByRole('tab', { name: /Crossing/ })).toHaveCount(0);
  expect((await saved(page)).trackFilter).toBe(1);

  // Without flex track the curves go too: every Rokuhan curve is printed.
  await palette.getByRole('button', { name: 'All', exact: true }).click();
  await palette.getByRole('checkbox', { name: 'Flex track' }).uncheck();
  await expect(palette.getByRole('tab', { name: /^Curve/ })).toHaveCount(0);
  expect((await saved(page)).flexTrack).toBe(false);

  // Saved with the layout: a reload brings both back.
  await page.reload();
  await expect(palette.getByRole('checkbox', { name: 'Flex track' })).not.toBeChecked();
  await expect(palette.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('shows a left/right pair once, the mirror image a press of F away', async ({ page }) => {
  await openApp(page);
  await newLayout(page, 'Z Hex Track 220');
  const palette = page.getByRole('navigation', { name: 'Tile palette' });
  await palette.getByRole('tab', { name: /Turnout/ }).click();
  await expect(palette.getByText('Turnout left', { exact: true })).toBeVisible();
  await expect(palette.getByText('Turnout right', { exact: true })).toHaveCount(0);
});
