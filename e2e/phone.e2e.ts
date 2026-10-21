import { expect, openWithLayout, test } from './helpers';

test.use({ viewport: { width: 390, height: 844 } });

test('fits a phone screen and opens the parts list as a full-screen panel', async ({ page }) => {
  await openWithLayout(page, { name: 'Kitchen loop', tiles: [{ id: 'a', typeId: 'straight', q: 0, r: 0, rotation: 0 }] });
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(390);
  await expect(page.getByRole('textbox', { name: 'Layout name' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();

  const parts = page.getByRole('complementary', { name: 'Parts list' });
  await expect(parts).toBeHidden();
  await page.getByRole('button', { name: 'Parts list' }).click();
  await expect(parts).toBeVisible();
  await expect(parts.getByText('S248', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close parts list' }).click();
  await expect(parts).toBeHidden();
});
