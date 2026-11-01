import { expect, openWithLayout, test } from './helpers';

const tile = (id: string, typeId: string, q: number) => ({ id, typeId, q, r: 0, rotation: 0, level: 0 });

test("shows the layout's tightest curve, plainly when it is as wide as KATO's R249", async ({ page }) => {
  await openWithLayout(page, { tiles: [tile('a', 'straight', 0), tile('b', 'curve-r249', 1)] });
  await expect(page.locator('.status')).toContainText('tightest curve R249');
  const parts = page.getByRole('complementary', { name: 'Parts list' });
  await expect(parts.getByText('Tightest curve R249.', { exact: true })).toBeVisible();
  await expect(parts.locator('.parts-caution')).toHaveCount(0);
});

test('advises checking the models when the tightest curve is below R249, as HEX TRAK\'s R216 is', async ({ page }) => {
  await openWithLayout(page, { tiles: [tile('a', 'straight', 0), tile('b', 'curve-r216', 1)] });
  await expect(page.locator('.status')).toContainText('tightest curve R216');
  const parts = page.getByRole('complementary', { name: 'Parts list' });
  await expect(parts.locator('.parts-caution')).toContainText('Tightest curve R216, tighter than R249');
  await page.screenshot({ path: 'test-results/tightest-curve.png' });
});

test('shows no tightest curve for straight track only', async ({ page }) => {
  await openWithLayout(page, { tiles: [tile('a', 'straight', 0)] });
  await expect(page.locator('.status')).not.toContainText('tightest curve');
});
