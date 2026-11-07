import { test as base, expect, type Page } from '@playwright/test';
import { KATO_N, type TestSystem } from '../src/testing/systems';

/**
 * Playwright's test, failing any test that logs a console error, throws an uncaught exception in the page, or does
 * something the Content Security Policy blocks (in the production build; see playwright.config.ts).
 */
export const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: [
    async ({ page, browserName }, use) => {
      const errors: string[] = [];
      const webkit = browserName === 'webkit';
      await page.exposeFunction('reportCspViolation', (text: string) => errors.push(`blocked by the CSP: ${text}`));
      await page.addInitScript((webkit) =>
        document.addEventListener('securitypolicyviolation', (e) => {
          // WebKit reports the styles of its own drop-down lists (a <select>'s style attribute, and an inline style
          // sheet with no source file) as blocked, though they still apply: the list looks the same with and without
          // the policy. Anything the app itself does has a source file.
          const ownStyles =
            (e.violatedDirective === 'style-src-attr' && (e.target as Element | null)?.tagName === 'SELECT') ||
            (e.violatedDirective === 'style-src-elem' && !e.sourceFile);
          if (webkit && ownStyles) return;
          (window as unknown as { reportCspViolation(text: string): void }).reportCspViolation(`${e.violatedDirective} ${e.blockedURI}`);
        }),
        webkit,
      );
      page.on('console', (msg) => {
        // Only the app's own errors: Firefox also logs Playwright's failed lookups, which the test reports anyway.
        // WebKit logs every policy violation, its own drop-down styles too; the listener above reports the rest.
        if (webkit && msg.text().startsWith('Refused to ') && msg.text().includes('Content Security Policy')) return;
        if (msg.type() === 'error' && msg.location().url.startsWith('http')) errors.push(`console error: ${msg.text()}`);
      });
      page.on('pageerror', (err) => errors.push(`uncaught: ${err.message}`));
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/** The autosave key and file format the app uses (see src/state/persistence.ts). */
export const STORAGE_KEY = 'hex-trak-designer/layout';

export interface SavedTile {
  id: string;
  typeId: string;
  q: number;
  r: number;
  rotation: number;
  /** Missing in version 1 files, which the app reads as level 0. */
  level?: number;
}

export interface SavedLayout {
  format: string;
  version: number;
  /** The layout system (version 3 on); missing means Hex TRAK. */
  system?: string;
  name: string;
  tiles: SavedTile[];
  ramps?: { id: string; tileIds: string[] }[];
  bomPrefs: Record<string, string>;
  gradeLimit?: number;
  trackFilter?: string | number;
  flexTrack?: boolean;
}

/** Open the app with nothing saved. */
export async function openApp(page: Page): Promise<void> {
  await page.goto('./');
  await expect(page.getByRole('application', { name: 'Layout canvas' })).toBeVisible();
}

/** Open the app with a layout already autosaved, as if the user had made it earlier. */
export async function openWithLayout(page: Page, layout: Partial<SavedLayout>): Promise<void> {
  const saved = { format: 'hex-trak-layout', version: 1, name: '', tiles: [], bomPrefs: {}, ...layout };
  // Only when nothing is saved yet, so a reload shows what the app saved since.
  await page.addInitScript(
    ([key, text]) => window.localStorage.getItem(key) ?? window.localStorage.setItem(key, text),
    [STORAGE_KEY, JSON.stringify(saved)],
  );
  await openApp(page);
}

/** The autosaved layout: what the app holds after the last change. */
export async function saved(page: Page): Promise<SavedLayout> {
  const text = await page.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY);
  if (text === null) throw new Error('nothing autosaved');
  return JSON.parse(text) as SavedLayout;
}

/** The saved tiles without their ids, which are random. */
export async function savedTiles(page: Page): Promise<Omit<SavedTile, 'id'>[]> {
  return (await saved(page)).tiles.map(({ typeId, q, r, rotation }) => ({ typeId, q, r, rotation }));
}

/** Start a new, empty layout in a layout system, by its hex system's name in the New menu ("Hex TRAK", "Z Hex Track 220"). */
export async function newLayout(page: Page, systemName: string): Promise<void> {
  await page.getByRole('button', { name: 'New' }).click();
  // The item's name is the hex system's name, its scale and its track, e.g. "Z Hex Track 220 Z scale · Rokuhan"; the hex
  // system's name is matched whole, so "Z Hex Track 220" doesn't also pick "Z Hex Track 275".
  const escaped = systemName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  await page.getByRole('menuitem', { name: new RegExp(`^${escaped}\\s*\\S+ scale · `) }).click();
}

/**
 * Screen position (CSS px) of a hex centre in a layout of layout system `sys` (Hex TRAK unless given), whose hexes are
 * D mm across the flats: for pointy-top hexes x = D (q + r/2), y = D · √3/2 · r (for Hex TRAK's 248 mm, ≈ 214.8 r mm).
 * The SVG's own transform maps mm to the screen.
 */
export async function hexOnScreen(page: Page, q: number, r: number, sys: TestSystem = KATO_N): Promise<{ x: number; y: number }> {
  const d = sys.acrossFlats;
  const mm = { x: d * (q + r / 2), y: ((d * Math.sqrt(3)) / 2) * r };
  return page.evaluate(({ x, y }) => {
    const svg = document.querySelector<SVGSVGElement>('svg[aria-label="Layout canvas"]')!;
    const p = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM()!);
    return { x: p.x, y: p.y };
  }, mm);
}

/** Press, move in small steps (so the app sees a drag) and release. */
async function dragMouse(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 10, from.y + 10, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

/** Drag a tile from the palette (on its current tab) onto a hex, in a layout of layout system `sys` (Hex TRAK unless given). */
export async function placeTile(page: Page, tileName: string, q: number, r: number, sys: TestSystem = KATO_N): Promise<void> {
  const box = (await page.getByRole('tabpanel').getByText(tileName, { exact: true }).boundingBox())!;
  await dragMouse(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, await hexOnScreen(page, q, r, sys));
}

/** Drag a placed tile from one hex to another. With `copy`, Alt is held so the tile is copied. */
export async function dragTile(page: Page, from: [number, number], to: [number, number], copy = false): Promise<void> {
  if (copy) await page.keyboard.down('Alt');
  await dragMouse(page, await hexOnScreen(page, ...from), await hexOnScreen(page, ...to));
  if (copy) await page.keyboard.up('Alt');
}

/** Click a hex (selects the tile on it, or clears the selection on an empty one). */
export async function clickHex(page: Page, q: number, r: number): Promise<void> {
  const p = await hexOnScreen(page, q, r);
  await page.mouse.click(p.x, p.y);
}
