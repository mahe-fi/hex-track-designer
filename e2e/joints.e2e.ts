import { expect, openWithLayout, test } from './helpers';

// Joints where two tiles' track ends meet more than 2 mm apart (Hex TRAK), even with each tile's track placed evenly:
// two #6 turnouts side by side, the second turned to face the first, meet 2.3 mm off on both tracks.

const passingLoop = [
  { id: 'a', typeId: 'turnout6-L', q: 0, r: 0, rotation: 0, level: 0 },
  { id: 'b', typeId: 'turnout6-R', q: 1, r: 0, rotation: 3, level: 0 },
];

test('marks track joints more than 2 mm off, counts them and lists both tiles in the parts list', async ({ page }) => {
  await openWithLayout(page, { tiles: passingLoop });
  await expect(page.locator('path.joint-off')).toHaveCount(2);
  await expect(page.locator('path.joint-off title').first()).toHaveText(/^#6 turnout, left and #6 turnout, right: track ends 2\.3 mm apart/);
  await expect(page.locator('.status')).toContainText('2 joints off');
  const section = page.getByRole('complementary', { name: 'Parts list' }).locator('section', {
    has: page.getByRole('heading', { name: 'Joints to check' }),
  });
  await expect(section).toContainText('2 joints have track ends more than 2 mm apart');
  await expect(section).toContainText('#6 turnout, left and #6 turnout, right: track ends 2.3 mm apart (2.3 mm too long)');
  await page.screenshot({ path: 'test-results/joints-off.png' });
});

test('leaves joints within 2 mm unmarked: a #6 turnout between straights', async ({ page }) => {
  await openWithLayout(page, {
    tiles: [
      { id: 's', typeId: 'straight', q: -1, r: 0, rotation: 0, level: 0 },
      { id: 'six', typeId: 'turnout6-L', q: 0, r: 0, rotation: 0, level: 0 },
      { id: 't', typeId: 'straight', q: 1, r: 0, rotation: 0, level: 0 },
    ],
  });
  await expect(page.locator('g.placed')).toHaveCount(3);
  await expect(page.locator('path.joint-off')).toHaveCount(0);
  await expect(page.locator('.status')).not.toContainText('joint');
});
