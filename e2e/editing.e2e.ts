import { clickHex, dragTile, expect, hexOnScreen, openApp, openWithLayout, placeTile, savedTiles, test } from './helpers';

const curve = (q: number, r: number, rotation: number) => ({ id: `c${q}${r}`, typeId: 'curve-r216', q, r, rotation });

test('places a tile dragged from the palette and lists its pieces', async ({ page }) => {
  await openApp(page);
  await placeTile(page, 'Straight', 0, 0);
  expect(await savedTiles(page)).toEqual([{ typeId: 'straight', q: 0, r: 0, rotation: 0 }]);
  await expect(page.locator('.status')).toHaveText('1 hex · 2 open ends');

  // A straight is one S248 (KATO 20-000) with the default build options.
  const parts = page.getByRole('complementary', { name: 'Parts list' });
  await expect(parts.getByRole('table', { name: 'Pieces used' }).locator('tbody tr:not(.group-row)')).toHaveText([/^1\s*S248.*20-000$/]);
  // Bought as one pack of four, leaving three spare.
  await expect(parts.getByRole('table', { name: 'Packs to buy' }).locator('tbody tr')).toHaveText([/^1\s*Straight 248 mm\s*4 × S248\s*20-000$/]);
  await expect(parts).toContainText('Spare pieces: 3 × S248');
});

test('places tiles from another palette tab', async ({ page }) => {
  await openApp(page);
  await page.getByRole('tab', { name: /Curves/ }).click();
  await placeTile(page, 'Curve R216', 1, -1);
  expect(await savedTiles(page)).toEqual([{ typeId: 'curve-r216', q: 1, r: -1, rotation: 0 }]);
});

test('moves a tile by dragging it, and copies it when Alt is held', async ({ page }) => {
  await openWithLayout(page, { tiles: [curve(0, 0, 2)] });
  await dragTile(page, [0, 0], [2, 0]);
  expect(await savedTiles(page)).toEqual([{ typeId: 'curve-r216', q: 2, r: 0, rotation: 2 }]);
  await dragTile(page, [2, 0], [1, 1], true);
  expect(await savedTiles(page)).toEqual([
    { typeId: 'curve-r216', q: 2, r: 0, rotation: 2 },
    { typeId: 'curve-r216', q: 1, r: 1, rotation: 2 },
  ]);
});

test('rotates the selected tile with R, Shift+R, the toolbar and the wheel', async ({ page }) => {
  await openWithLayout(page, { tiles: [curve(0, 0, 0)] });
  await clickHex(page, 0, 0);
  const rotation = async () => (await savedTiles(page))[0].rotation;

  await page.keyboard.press('r');
  expect(await rotation()).toBe(1);
  await page.keyboard.press('Shift+R');
  await page.keyboard.press('Shift+R');
  expect(await rotation()).toBe(5);
  await page.getByRole('button', { name: 'Rotate clockwise' }).click();
  expect(await rotation()).toBe(0);

  // Wheel down over the selected tile turns it clockwise, one step per notch.
  const centre = await hexOnScreen(page, 0, 0);
  await page.mouse.move(centre.x, centre.y);
  await page.mouse.wheel(0, 100);
  await expect.poll(rotation).toBe(1);
  await page.mouse.wheel(0, -100);
  await page.mouse.wheel(0, -100);
  await expect.poll(rotation).toBe(5);
});

test('zooms with the wheel away from the selected tile, leaving tiles alone', async ({ page }) => {
  await openWithLayout(page, { tiles: [curve(0, 0, 0), curve(1, 0, 0)] });
  await clickHex(page, 0, 0);
  const hexWidth = async () => (await hexOnScreen(page, 2, 0)).x - (await hexOnScreen(page, 1, 0)).x;
  const before = await hexWidth();
  const over = await hexOnScreen(page, 1, 0);
  await page.mouse.move(over.x, over.y); // over a tile that isn't selected
  await page.mouse.wheel(0, -300);
  await expect.poll(hexWidth).toBeGreaterThan(before * 1.2); // zoomed in
  expect((await savedTiles(page)).map((t) => t.rotation)).toEqual([0, 0]);
});

test('mirrors and deletes the selected tile', async ({ page }) => {
  await openWithLayout(page, { tiles: [{ id: 'a', typeId: 'turnout4-L', q: 0, r: 0, rotation: 0 }] });
  await clickHex(page, 0, 0);
  await page.keyboard.press('f');
  expect((await savedTiles(page))[0].typeId).toBe('turnout4-R');
  await page.keyboard.press('Delete');
  expect(await savedTiles(page)).toEqual([]);
});

test('mirrors and deletes the selected tile with the toolbar icons', async ({ page }) => {
  await openWithLayout(page, { tiles: [{ id: 'a', typeId: 'turnout4-L', q: 0, r: 0, rotation: 0 }] });
  const mirror = page.getByRole('button', { name: 'Mirror' });
  const remove = page.getByRole('button', { name: 'Delete' });
  await expect(mirror).toBeDisabled();
  await clickHex(page, 0, 0);
  await expect(mirror.locator('svg')).toBeVisible();
  await page.locator('.toolbar').screenshot({ path: 'test-results/toolbar-icons.png' });
  await mirror.click();
  expect((await savedTiles(page))[0].typeId).toBe('turnout4-R');
  await remove.click();
  expect(await savedTiles(page)).toEqual([]);
});

test('undoes and redoes with the keyboard and the toolbar', async ({ page }) => {
  await openApp(page);
  const undo = page.getByRole('button', { name: 'Undo' });
  const redo = page.getByRole('button', { name: 'Redo' });
  await expect(undo).toBeDisabled();

  await placeTile(page, 'Straight', 0, 0);
  await page.keyboard.press('r');
  await page.keyboard.press('Control+z');
  expect(await savedTiles(page)).toEqual([{ typeId: 'straight', q: 0, r: 0, rotation: 0 }]);
  await undo.click();
  expect(await savedTiles(page)).toEqual([]);
  await expect(undo).toBeDisabled();

  await redo.click();
  await page.keyboard.press('Control+Shift+Z');
  expect(await savedTiles(page)).toEqual([{ typeId: 'straight', q: 0, r: 0, rotation: 1 }]);
  await expect(redo).toBeDisabled();
});

test('starts with nothing to undo after restoring the autosaved layout', async ({ page }) => {
  await openWithLayout(page, { tiles: [curve(0, 0, 0)] });
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  await page.keyboard.press('Control+z');
  expect(await savedTiles(page)).toHaveLength(1);
});

test('keeps the layout after a reload', async ({ page }) => {
  await openApp(page);
  await placeTile(page, 'Straight', 0, 0);
  await page.keyboard.press('r');
  await page.reload();
  await expect(page.locator('.status')).toHaveText(/^1 hex/);
  expect(await savedTiles(page)).toEqual([{ typeId: 'straight', q: 0, r: 0, rotation: 1 }]);
});

test('places a scenery tile, which has no track and adds no parts', async ({ page }) => {
  await openApp(page);
  await page.getByRole('tab', { name: /Scenery/ }).click();
  await placeTile(page, 'Scenery', 0, 0);
  expect(await savedTiles(page)).toEqual([{ typeId: 'scenery', q: 0, r: 0, rotation: 0 }]);
  await expect(page.locator('.status')).toContainText('1 hex');
  await expect(page.locator('.status')).not.toContainText('open');
  await expect(page.getByRole('complementary', { name: 'Parts list' })).toContainText('These tiles have no track, so they need no pieces.');
  await page.screenshot({ path: 'test-results/scenery.png' });
});
