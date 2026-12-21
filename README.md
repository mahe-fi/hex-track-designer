# Hex Track Designer

Plan model railway layouts of [hexagonal track tiles](https://mahe-fi.github.io/hex-track-designer/hex-track.html) in your
browser, and get the list of track pieces and printed parts to build them.

**[Open the designer](https://mahe-fi.github.io/hex-track-designer/app/)** ·
**[Documentation](https://mahe-fi.github.io/hex-track-designer/)**

![The designer with a figure eight, a bridge and a siding, and its parts list](site/public/designer-light.png)

- **Place hexagonal tiles** from a palette, rotate and mirror them, copy and move groups, with undo.
- **Check the track:** open ends, track that doesn't line up, and tiles in each other's way are marked as you go.
- **Two levels:** raise tiles onto a second level and join them with ramps; the designer works out each ramp tile's
  height and grade.
- **Parts list:** the track pieces, rounded up to the maker's packs, plus ramp spacers, support posts and printed parts.
- **Save and print:** layouts are kept in the browser, exported as files, and printed as a PDF with the parts list.
- **Hex systems:** Hex TRAK in N scale with KATO Unitrack, the original, and Z Hex Track 220 and 275 in Z scale with
  Rokuhan track.

It runs entirely in your browser: no account, no server, nothing sent anywhere.

Hex Track Designer is inspired by and expands the original Hex TRAK, which was originated by Justin (TableTopRailroad)
and developed with [Train Trax UK](https://traintrax.co.uk/hex-trak). The tiles and their geometry follow Terry Moore's
[Hex-TRAK Introduction](https://ntrak.org/Mini-Modules#hex), published by NTRAK.

## Contributing

Issues and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). To report a problem, open an issue and
attach the exported layout that shows it.

## Licences

- **Code** (everything not listed below): MIT, see [LICENSE](LICENSE). © 2026 Markus Heikkilä.
- **Printable models:** [`models/`](models/) and the templates and guides in [`test-fit/`](test-fit/) are under
  [CC BY-NC-SA 4.0](models/LICENSE) (attribution, non-commercial, share alike). © 2026 Markus Heikkilä.
- **Third-party code:** the built app includes open-source packages (React, zustand, jsPDF and their dependencies). The
  build writes their notices to `third-party-notices.txt` beside the app, linked from its About dialog, and fails if a
  bundled package's licence isn't on the allowlist in [`scripts/thirdPartyNotices.ts`](scripts/thirdPartyNotices.ts).

## Trademarks

Hex TRAK, KATO, Unitrack, Rokuhan and Märklin are their owners' names. This project is not affiliated with any of
them. Piece dimensions are facts taken from their published catalogs; their documents are linked, not copied (see
[`docs/background/README.md`](docs/background/README.md)).

## Development

How the app works is in [docs/](docs/README.md); the roadmap is in the
[issues](https://github.com/mahe-fi/hex-track-designer/issues) (see [CONTRIBUTING.md](CONTRIBUTING.md)); the rules for
working on the code, for people and AI agents alike, in [AGENTS.md](AGENTS.md). The default branch is `main`; work happens on topic branches
merged into `main` by pull request.

### Getting started

```sh
git clone https://github.com/mahe-fi/hex-track-designer.git
cd hex-track-designer
corepack enable pnpm   # once, if pnpm isn't installed yet
pnpm install           # the packages, and Playwright's browsers for the browser tests
pnpm dev               # the designer at http://localhost:5173/
pnpm test              # unit tests
```

The tools are listed below. On Linux, `pnpm install` also fetches the system libraries the browsers lack (see the
system libraries below).

### Tools

| Tool | Needed for | How to get it |
|---|---|---|
| **Git** | everything | your system's usual way |
| **Node.js**, the major version in `.nvmrc` | everything | any installer or version manager; most version managers read `.nvmrc` |
| **pnpm**, the version in `package.json` (`packageManager`) | installing, scripts | `corepack enable pnpm` (Corepack comes with Node 24), or pnpm's own installer |
| **Playwright's Firefox, Chromium and WebKit** | browser tests (Firefox also for the figure scripts) | automatic: `pnpm install` downloads them (`postinstall`); again by hand with `pnpm exec playwright install firefox chromium webkit` |
| **GitHub CLI** (`gh`), recommended | pull requests and CI checks from the command line, which AI agents use (AGENTS.md) | [cli.github.com](https://cli.github.com), then `gh auth login` |
| **keyhole**, optional | the MCP servers in `keyhole.json` for AI agents (a Playwright browser, needing no secrets) | keyhole's own installer, then `keyhole apply` in the checkout; it writes `.mcp.json`, which git ignores |

Only pnpm is used: no npm or yarn lockfile is kept.

**The browsers' system libraries (Linux only).** Playwright's browsers are built for Ubuntu and need shared libraries
a desktop system normally has, but a minimal system (WSL's Ubuntu, a container) may lack; WebKit needs the most
(GStreamer, ICU and more), and on other distributions (Fedora, Arch…) some versions differ from the system's.
`pnpm install` fills these in without administrator rights: after downloading the browsers it runs
`pnpm setup:browser-libs` (`scripts/setupBrowserLibs.mts`), which

- asks `ldd` which libraries each browser can't find;
- downloads the Ubuntu packages that hold them from archive.ubuntu.com (the release Playwright built the browsers for:
  the system's own on Ubuntu and distributions built on it, 24.04 elsewhere), checks them against the archive's
  checksums, and unpacks them into `~/.cache/hex-track-designer/browser-libs/`, shared by all checkouts;
- links them into WebKit's folder, and writes a file `.env` in the checkout that turns off Playwright's library check
  for the windowed WebKit (the headless tests don't use it) and, if Firefox or Chromium need libraries too, points
  `LD_LIBRARY_PATH` at them. The browser tests read `.env`; git ignores it. It may set only these two variables, and
  the tests stop if it sets anything else.

Where nothing is missing (macOS, Windows, CI, a full desktop) it does nothing. When Playwright downloads a new
browser, it may print a warning that libraries are missing just before this step fills them in. After an install it only reports
problems; run `pnpm setup:browser-libs` to see what it does, or to try again after a network error. A library it can't
place is named in its message: install that one with your package manager. On Debian, which has browser builds of its
own, install the libraries with `pnpm exec playwright install-deps` (needs administrator rights) instead.

### WSL

The app is developed under WSL (Windows Subsystem for Linux) too. Two things differ there:

- **The browsers need libraries WSL's Ubuntu doesn't install;** `pnpm install` fetches them (see above).
- **A checkout on a Windows drive** (`/mnt/c`, `/mnt/d`…) doesn't pass file changes to Linux file watchers, so the dev
  server switches to polling there by itself (`vite.config.ts`). That works, but slower; a checkout in the Linux file
  system (under `~`) is faster.

### Commands

```sh
pnpm install        # also downloads Playwright's Firefox, Chromium and WebKit
pnpm dev            # dev server
pnpm test           # unit tests (about 1 s; skips the slow research search)
pnpm test:all       # every test, including the research search (about 15 s)
pnpm test:research  # only the research search
pnpm test:e2e       # browser smoke tests with Playwright in Firefox, Chromium and WebKit (about 45 s)
pnpm test:e2e:built # the same, against the built site under its subpath, with its Content Security Policy (about 60 s)
pnpm setup:browser-libs  # fetch the system libraries the browsers lack (Linux; pnpm install runs it)
pnpm research       # regenerate docs/research (the Hex TRAK tile search)
pnpm research:rokuhan  # regenerate docs/research/rokuhan (the Rokuhan tile search)
pnpm research:eishindo # regenerate docs/research/eishindo (the Eishindo T gauge tile search)
pnpm test-fit       # regenerate the test-fit kits in test-fit/
pnpm build          # typecheck + production build of the app
pnpm build:site     # the GitHub Pages site in dist: documentation pages at the root, the app in app/
pnpm preview:site   # serve it at http://localhost:4173/hex-track-designer/
pnpm docs:dev       # dev server for the documentation pages (site/)
node scripts/site-screenshots.mjs     # the front page's screenshots of the example layout (site/public/)
node scripts/palette-screenshots.mjs  # the screenshots in docs/palette/
node scripts/rokuhan-figures.mjs      # the figures in docs/z-hex-track/
pnpm lint
```
