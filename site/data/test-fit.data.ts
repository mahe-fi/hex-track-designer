import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { findSystem } from '../../src/systems';
import { systemName } from '../../src/systems/types';
import { tileType } from '../../src/catalog/tiles';
import { KITS, missText, sheetTracks, type Kit } from '../../src/testfit/sheets';

/** test-fit/ in the repository; the site build copies each kit's files to the same path in the site (config.ts). */
const KITS_DIR = join(import.meta.dirname, '../../test-fit');

const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} kB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/** What each kit file is, by its name and the paper the kit's sheets are drawn for. */
function describeFile(kit: Kit, name: string): string {
  if (name === 'sheets-a3.pdf') return 'Sheets, A3 portrait, one page each';
  if (name === 'sheets-a4.pdf' && kit.paper === 'A4') return 'Sheets, A4 portrait, one page each';
  if (name === 'sheets-a4.pdf') return 'The same sheets on A4: two landscape pages each, to tape together';
  const guide = /^curve-guide-(.+)\.stl$/.exec(name);
  if (guide) return `Bending guide ${guide[1].replace(/-/g, ' ').replace(/^r/, 'R').replace(/ r/, ' + R').replace(/^s/, 'S')}`;
  return name;
}

/**
 * The kits for the Test fit page, from the app's own kit definitions (src/testfit/) and the files in test-fit/: each
 * kit's sheets with what they check and the fit each track is expected to have, and its files with their sizes.
 */
export default {
  watch: ['../../test-fit/*/*'],
  load: () =>
    KITS.map((kit) => {
      const system = findSystem(kit.systemId)!;
      const files = readdirSync(join(KITS_DIR, kit.id))
        .filter((name) => /\.(pdf|stl)$/.test(name))
        .sort((a, b) => Number(a.endsWith('.stl')) - Number(b.endsWith('.stl')) || a.localeCompare(b))
        .map((name) => ({
          name,
          href: `/test-fit/${kit.id}/${name}`,
          size: size(statSync(join(KITS_DIR, kit.id, name)).size),
          description: describeFile(kit, name),
        }));
      return {
        id: kit.id,
        system: systemName(system),
        sheets: kit.sheets.map((sheet) => ({
          id: sheet.id,
          tile: tileType(system, sheet.tileId).name,
          checks: sheet.checks,
          tracks: sheetTracks(system, sheet).map((t) => ({ label: t.label, expected: missText(t.miss) })),
        })),
        files,
      };
    }),
};
