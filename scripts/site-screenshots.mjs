// The screenshots of the documentation site (site/): the app with the example layout, in light and dark mode. Run with
// `node scripts/site-screenshots.mjs` (Playwright's Firefox; see "Tools" in README.md); writes PNGs to site/public/.
import { readFileSync } from 'node:fs';
import { firefox } from '@playwright/test';
import { createServer } from 'vite';

const PUBLIC = new URL('../site/public/', import.meta.url);
const PORT = 5177;
const LAYOUT = readFileSync(new URL('examples/two-level-oval.json', PUBLIC), 'utf8');

const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await firefox.launch();
try {
  for (const scheme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 800 }, colorScheme: scheme });
    await page.goto(`http://localhost:${PORT}/`);
    await page.evaluate((text) => localStorage.setItem('hex-trak-designer/layout', text), LAYOUT);
    await page.reload();
    await page.getByRole('button', { name: 'Fit' }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: new URL(`designer-${scheme}.png`, PUBLIC).pathname });
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
