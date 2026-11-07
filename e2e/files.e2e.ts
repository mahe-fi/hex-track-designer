import { readFile } from 'node:fs/promises';
import { expect, newLayout, openApp, openWithLayout, saved, savedTiles, test } from './helpers';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const straight = { id: 'a', typeId: 'straight', q: 0, r: 0, rotation: 0, level: 0 };

test('names the layout, with Enter storing the name and Escape putting it back', async ({ page }) => {
  await openApp(page);
  const name = page.getByRole('textbox', { name: 'Layout name' });
  await name.fill('  Kitchen   loop ');
  await name.press('Enter');
  await expect(name).toHaveValue('Kitchen loop');
  expect((await saved(page)).name).toBe('Kitchen loop');

  await name.fill('Something else');
  await name.press('Escape');
  await expect(name).toHaveValue('Kitchen loop');

  // Undo takes the name back; it's one step however many letters were typed.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(name).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
});

test('exports the layout as a file named after it, and imports it again', async ({ page }) => {
  await openWithLayout(page, { name: 'Kitchen loop', tiles: [straight], bomPrefs: { S248: '4xS62' } });

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe(`kitchen-loop-${today()}.json`);
  const text = await readFile(await file.path(), 'utf8');
  expect(JSON.parse(text)).toEqual({
    format: 'hex-trak-layout',
    version: 3,
    system: 'kato-n',
    name: 'Kitchen loop',
    tiles: [straight],
    ramps: [],
    bomPrefs: { S248: '4xS62' },
    gradeLimit: 5,
    trackFilter: 'all',
    flexTrack: true,
  });

  // Start again, then bring the file back.
  page.once('dialog', (d) => d.accept());
  await newLayout(page, 'Hex TRAK');
  expect(await saved(page)).toMatchObject({ name: '', tiles: [] });
  await page.locator('input[type=file]').setInputFiles({ name: 'layout.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(page.getByRole('textbox', { name: 'Layout name' })).toHaveValue('Kitchen loop');
  expect(await saved(page)).toMatchObject({ name: 'Kitchen loop', tiles: [straight], bomPrefs: { S248: '4xS62' } });
});

test('refuses a file that is not a layout, with a notice', async ({ page }) => {
  await openApp(page);
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await expect(page.getByText("This file isn't a Hex TRAK layout.")).toBeVisible();
});

test('saves a PDF named after the layout', async ({ page }) => {
  await openWithLayout(page, { name: 'Kitchen loop', tiles: [straight] });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'PDF' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe(`kitchen-loop-${today()}.pdf`);
  const pdf = await readFile(await file.path(), 'latin1');
  expect(pdf.startsWith('%PDF-')).toBe(true);
  expect(pdf).toContain('/Title (Kitchen loop'); // document title in the PDF's metadata
});

test('falls back to the default file name for an unnamed layout', async ({ page }) => {
  await openWithLayout(page, { tiles: [straight] });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  expect((await download).suggestedFilename()).toBe(`hex-track-layout-${today()}.json`);
  expect(await savedTiles(page)).toHaveLength(1);
});
