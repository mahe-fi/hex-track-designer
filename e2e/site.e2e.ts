import { expect, test } from './helpers';

// The documentation pages of the built site (site/): the front page, the track system pages with their tile catalogs,
// and the example layout they offer, which must open in the designer. The fixture fails a test on console errors.

test.skip(!process.env.E2E_BUILT, 'the documentation pages are built with the site');

test('shows the front page with the screenshot and a link to the guide', async ({ page }) => {
  await page.goto('../');
  await expect(page.getByRole('heading', { name: 'HEX TRAK Designer', level: 1 })).toBeVisible();
  await expect(page.locator('img.screenshot:visible')).toHaveCount(1);
  await page.getByRole('link', { name: 'Read the guide' }).click();
  await expect(page.getByRole('heading', { name: 'What HEX TRAK is', level: 1 })).toBeVisible();
});

test('lists the KATO N tiles with their pictures and pieces', async ({ page }) => {
  await page.goto('../kato-n.html');
  const straight = page.locator('.tile-card', { hasText: /^Straight1 ×/ });
  await expect(straight.locator('svg .hex')).toHaveCount(1);
  await expect(straight).toContainText('1 × 20-000 Straight 248 mm');
  await expect(page.locator('.tile-card', { hasText: /^Compact turnout, leftMirror/ })).toContainText('Mirror image: Compact turnout, right');
});

test('opens the example layout from the front page in the designer', async ({ page }) => {
  await page.goto('../');
  const href = await page.getByRole('link', { name: 'Download it' }).getAttribute('href');
  const layout = await (await page.request.get(new URL(href!, page.url()).href)).text();
  await page.goto('./');
  await page.evaluate((text) => localStorage.setItem('hex-trak-designer/layout', text), layout);
  await page.reload();
  await expect(page.getByLabel('Layout name')).toHaveValue('Figure eight');
  await expect(page.locator('.status-open')).toHaveText(/1 open end/); // the siding's stub
  await expect(page.locator('.status-mismatch')).toHaveCount(0);
});

test('leads from the About dialog to the page on reporting a problem, and on to the issue form', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'About' }).click();
  await page.getByRole('link', { name: 'Report a problem' }).click();
  await expect(page.getByRole('heading', { name: 'Reporting a problem', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open an issue' })).toHaveAttribute('href', /\/issues\/new\?template=bug_report\.yml$/);
});
