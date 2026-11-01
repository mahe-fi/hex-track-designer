import { expect, openApp, test } from './helpers';

// The drafting sheet palette (docs/palette.md): a cool grey ground in light mode, deep slate in dark mode, following the
// system setting.
const ground = (page: import('@playwright/test').Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test('uses the light drafting palette when the system is in light mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openApp(page);
  expect(await ground(page)).toBe('rgb(223, 228, 232)'); // #dfe4e8
});

test('turns dark with the system, controls included', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openApp(page);
  expect(await ground(page)).toBe('rgb(27, 33, 39)'); // #1b2127
  const button = page.getByRole('button', { name: 'Fit' });
  expect(await button.evaluate((b) => getComputedStyle(b).backgroundColor)).toBe('rgb(47, 55, 64)'); // #2f3740
  expect(await button.evaluate((b) => getComputedStyle(b).color)).toBe('rgb(230, 235, 240)'); // #e6ebf0
});
