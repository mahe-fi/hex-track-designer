/**
 * The documentation pages of the site (milestone 6.6; content in 6.7), built with VitePress into dist/docs beside the
 * app. `pnpm build:site` builds both for GitHub Pages; `pnpm docs:dev` serves the pages alone while writing them.
 *
 * The pages live at <site base>docs/, one directory, no subfolders: the link back to the app is the relative '../',
 * which only reaches the app from a page directly in docs/.
 */
import { defineConfig } from 'vitepress';
import { thirdPartyNotices } from '../../scripts/thirdPartyNotices';

/** The site's path, as for the app (vite.config.ts): /hex-trak-designer/ on GitHub Pages, / otherwise. */
const siteBase = process.env.SITE_BASE ?? '/';

export default defineConfig({
  title: 'HEX TRAK Designer',
  description: 'Plan HEX TRAK model railway layouts, and build the tiles: track systems, parts and printed pieces.',
  lang: 'en',
  base: `${siteBase}docs/`,
  outDir: '../dist/docs',
  cleanUrls: false,
  // The docs pages' own bundle (Vue, VitePress's theme) gets its notices too, at docs/third-party-notices.txt.
  vite: { plugins: [thirdPartyNotices()] },
  themeConfig: {
    nav: [{ text: 'Open the designer', link: '../', target: '_self' }],
    socialLinks: [{ icon: 'github', link: 'https://github.com/mahe-fi/hex-trak-designer' }],
    footer: {
      message:
        'Code under the MIT licence, printable models under CC BY-NC-SA 4.0. <a href="third-party-notices.txt" target="_self">Third-party notices</a>',
      copyright: '© 2026 Markus Heikkilä. HEX TRAK, KATO, Unitrack, Rokuhan and Märklin are their owners\' names; this project is not affiliated with any of them.',
    },
  },
});
