import { expect, test } from './helpers';

// The documentation pages of the built site (site/): the front page, the layout system pages with their tile catalogs,
// and the example layout they offer, which must open in the designer. The fixture fails a test on console errors.

test.skip(!process.env.E2E_BUILT, 'the documentation pages are built with the site');

test('shows the front page with the screenshot and a link to the guide', async ({ page }) => {
  await page.goto('../');
  await expect(page.getByRole('heading', { name: 'Hex Track Designer', level: 1 })).toBeVisible();
  await expect(page.locator('img.screenshot:visible')).toHaveCount(1);
  await page.getByRole('link', { name: 'Read the guide' }).click();
  await expect(page.getByRole('heading', { name: 'What Hex Track is', level: 1 })).toBeVisible();
});

test('lists the Hex TRAK tiles with their pictures and pieces', async ({ page }) => {
  await page.goto('../hex-trak.html');
  await expect(page.getByRole('heading', { name: 'Hex TRAK', level: 1 })).toBeVisible();
  await expect(page.locator('table')).toContainText('N scale, KATO Unitrack');
  const straight = page.locator('.tile-card', { hasText: /^Straight1 ×/ });
  await expect(straight.locator('svg .hex')).toHaveCount(1);
  await expect(straight).toContainText('1 × 20-000 Straight 248 mm');
  await expect(page.locator('.tile-card', { hasText: /^Compact turnout, leftMirror/ })).toContainText('Mirror image: Compact turnout, right');
});

test('lists the Z Hex Track 275 tiles with their stock pieces', async ({ page }) => {
  await page.goto('../z-hex-track-275.html');
  await expect(page.getByRole('heading', { name: 'Z Hex Track 275', level: 1 })).toBeVisible();
  const curve = page.locator('.tile-card', { hasText: /^Curve R195\d+ ×/ });
  await expect(curve.locator('svg .hex')).toHaveCount(1);
  await expect(curve).toContainText('R032');
  await expect(curve).toContainText('R030');
});

test('lists the T Hex Track 180 tiles with their Eishindo pieces, crossings included', async ({ page }) => {
  await page.goto('../t-hex-track-180.html');
  await expect(page.getByRole('heading', { name: 'T Hex Track 180', level: 1 })).toBeVisible();
  // The straight is S120 + S60; the 30° crossing tile has the crossing itself.
  const straight = page.locator('.tile-card', { hasText: /^Straight1 ×/ });
  await expect(straight.locator('svg .hex')).toHaveCount(1);
  await expect(straight).toContainText('R-023');
  await expect(straight).toContainText('R-003');
  await expect(page.locator('.tile-card', { hasText: /^Crossing 30°\d+ ×/ })).toContainText('R-029');
});

test('offers every test-fit kit file for download, from the Test fit page', async ({ page }) => {
  await page.goto('../help.html');
  await page.getByRole('link', { name: 'Test fit', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Test fit', level: 1 })).toBeVisible();
  const links = page.locator('a[download]');
  // Z Hex Track 275: 2 PDFs; Z Hex Track 220: 2 PDFs and 5 guides; Hex TRAK: 2 PDFs; T Hex Track 180: 1 PDF.
  await expect(links).toHaveCount(12);
  for (const href of await links.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))) {
    const response = await page.request.get(href);
    expect(response.status(), href).toBe(200);
    expect((await response.body()).length, href).toBeGreaterThan(10_000);
  }
  await expect(page.getByRole('link', { name: 'test fit report' })).toHaveAttribute('href', /template=test_fit\.yml/);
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
