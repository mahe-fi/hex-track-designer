import { clickHex, expect, openApp, openWithLayout, saved, test } from './helpers';

// The About dialog (milestone 6.3): credit, trademarks, privacy and licences, with the third-party notices the build
// writes beside the app.

test('opens About from the toolbar with the credit, disclaimer and licences, and closes it', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'About' }).click();
  const about = page.getByRole('dialog', { name: 'HEX TRAK Designer' });
  await expect(about).toBeVisible();
  await expect(about).toContainText('Train Trax UK');
  await expect(about).toContainText('not affiliated');
  await expect(about).toContainText('Nothing is sent anywhere');
  await expect(about.getByRole('link', { name: 'Third-party notices' })).toHaveAttribute('href', '/third-party-notices.txt');
  await page.keyboard.press('Escape');
  await expect(about).toBeHidden();
  await page.getByRole('button', { name: 'About' }).click();
  await about.getByRole('button', { name: 'Close' }).click();
  await expect(about).toBeHidden();
});

test('keeps keys pressed in About away from the layout behind it', async ({ page }) => {
  await openWithLayout(page, { tiles: [{ id: 'a', typeId: 'straight', q: 0, r: 0, rotation: 0, level: 0 }] });
  await clickHex(page, 0, 0);
  await page.getByRole('button', { name: 'About' }).click();
  await page.keyboard.press('Delete');
  await page.keyboard.press('r');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  expect((await saved(page)).tiles).toEqual([{ id: 'a', typeId: 'straight', q: 0, r: 0, rotation: 0, level: 0 }]);
});

test('serves the third-party notices with the built app', async ({ page }) => {
  test.skip(!process.env.E2E_BUILT, 'the notices are written by the production build');
  const response = await page.request.get('/third-party-notices.txt');
  expect(response.ok()).toBe(true);
  const text = await response.text();
  expect(text).toMatch(/^HEX TRAK Designer: third-party notices/);
  for (const name of ['react', 'zustand', 'jspdf']) expect(text).toMatch(new RegExp(`^${name} \\d`, 'm'));
});
