/**
 * The documentation pages of the site (docs/site.md), built with VitePress into dist, the site's front page;
 * the app goes in dist/app. `pnpm build:site` builds both for GitHub Pages (the pages first, as VitePress empties dist);
 * `pnpm docs:dev` serves the pages alone while writing them.
 *
 * Links to the app and to the notices go through the site base, so they work from pages in subfolders too.
 */
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vitepress';
import { thirdPartyNotices } from '../../scripts/thirdPartyNotices';

// The data loaders (site/data/) import the app's own modules, written for Vite's bundler rather than Node's module rules
// that Vite's newer config loader warns about. They load fine; keep the warnings out of the build's output.
process.env.VITE_CONFIG_NATIVE_IGNORE_WARNING ??= 'true';

/** The site's path, as for the app (vite.config.ts): /hex-track-designer/ on GitHub Pages, / otherwise. */
const siteBase = process.env.SITE_BASE ?? '/';

export default defineConfig({
  title: 'Hex Track Designer',
  description: 'Plan model railway layouts of hexagonal track tiles (Hex TRAK in N scale, Z Hex Track in Z scale), and build the tiles: hex systems, track, parts and printed pieces.',
  lang: 'en',
  base: siteBase,
  outDir: '../dist',
  cleanUrls: false,
  // The pages' own bundle (Vue, VitePress's theme) gets its notices too, at the site root (the app's are in app/).
  vite: { plugins: [thirdPartyNotices()] },
  // The test-fit kits' sheets and guides, copied from test-fit/ so the Test fit page's links serve what the repository
  // holds (its previews and READMEs stay in the repository).
  buildEnd: ({ outDir }) => {
    const kits = join(import.meta.dirname, '../../test-fit');
    for (const kit of readdirSync(kits, { withFileTypes: true }).filter((d) => d.isDirectory())) {
      mkdirSync(join(outDir, 'test-fit', kit.name), { recursive: true });
      for (const name of readdirSync(join(kits, kit.name)).filter((n) => /\.(pdf|stl)$/.test(n))) {
        cpSync(join(kits, kit.name, name), join(outDir, 'test-fit', kit.name, name));
      }
    }
  },
  themeConfig: {
    // The app is outside VitePress: _self makes it a full page load rather than a route inside the pages.
    nav: [{ text: 'Open the designer', link: '/app/', target: '_self' }],
    sidebar: [
      { text: 'What Hex Track is', link: '/hex-track' },
      { text: 'Hex TRAK', link: '/hex-trak' },
      { text: 'Z Hex Track 220', link: '/z-hex-track-220' },
      { text: 'Z Hex Track 275', link: '/z-hex-track-275' },
      { text: 'Building the tiles', link: '/building' },
      { text: 'Using the designer', link: '/designer' },
      { text: 'Test fit', link: '/test-fit' },
      { text: 'Want to help?', link: '/help' },
      { text: 'Reporting a problem', link: '/report' },
    ],
    outline: [2, 3],
    socialLinks: [{ icon: 'github', link: 'https://github.com/mahe-fi/hex-track-designer' }],
    footer: {
      message:
        `Code under the MIT licence, printable models under CC BY-NC-SA 4.0. <a href="${siteBase}third-party-notices.txt" target="_self">Third-party notices</a>`,
      copyright: '© 2026 Markus Heikkilä. Hex TRAK, KATO, Unitrack, Rokuhan and Märklin are their owners\' names; this project is not affiliated with any of them.',
    },
  },
});
