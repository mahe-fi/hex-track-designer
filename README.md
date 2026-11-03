# HEX TRAK Designer

Plan [HEX TRAK](https://mahe-fi.github.io/hex-trak-designer/hex-trak.html) model railway layouts in your browser, and get
the list of track pieces and printed parts to build them.

**[Open the designer](https://mahe-fi.github.io/hex-trak-designer/app/)** ·
**[Documentation](https://mahe-fi.github.io/hex-trak-designer/)**

![The designer with a figure eight, a bridge and a siding, and its parts list](site/public/designer-light.png)

- **Place hexagonal tiles** from a palette, rotate and mirror them, copy and move groups, with undo.
- **Check the track:** open ends, track that doesn't line up, and tiles in each other's way are marked as you go.
- **Two levels:** raise tiles onto a second level and join them with ramps; the designer works out each ramp tile's
  height and grade.
- **Parts list:** the track pieces, rounded up to the maker's packs, plus ramp spacers, support posts and printed parts.
- **Save and print:** layouts are kept in the browser, exported as files, and printed as a PDF with the parts list.
- **Track systems:** KATO Unitrack in N scale (the original HEX TRAK), and Rokuhan in Z scale.

It runs entirely in your browser: no account, no server, nothing sent anywhere.

HEX TRAK was originated by Justin (TableTopRailroad) and developed with [Train Trax UK](https://traintrax.co.uk/hex-trak).
The tiles and their geometry follow Terry Moore's [Hex-TRAK Introduction](https://ntrak.org/Mini-Modules#hex), published
by NTRAK.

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

HEX TRAK, KATO, Unitrack, Rokuhan and Märklin are their owners' names. This project is not affiliated with any of
them. Piece dimensions are facts taken from their published catalogs; their documents are linked, not copied (see
[`docs/background/README.md`](docs/background/README.md)).

## Development

The plan, the domain model and the milestones are in [docs/PLAN.md](docs/PLAN.md); the rules for working on the code,
for people and AI agents alike, in [AGENTS.md](AGENTS.md). The default branch is `main`; work happens on topic branches
merged into `main` by pull request.

### Tools

| Tool | Needed for | How to get it |
|---|---|---|
| **Git** | everything | your system's usual way |
| **Node.js**, the major version in `.nvmrc` | everything | any installer or version manager; most version managers read `.nvmrc` |
| **pnpm**, the version in `package.json` (`packageManager`) | installing, scripts | `corepack enable pnpm` (Corepack comes with Node 24), or pnpm's own installer |
| **Firefox for Playwright** | browser tests, figure scripts | automatic: `pnpm install` downloads it (`postinstall`); again by hand with `pnpm exec playwright install firefox` |
| **GitHub CLI** (`gh`), recommended | pull requests and CI checks from the command line, which AI agents use (AGENTS.md) | [cli.github.com](https://cli.github.com), then `gh auth login` |

Only pnpm is used: no npm or yarn lockfile is kept.

**Firefox's system libraries (Linux only).** Playwright's Firefox needs some shared libraries a desktop system normally
has, but a minimal server or container may lack. If `pnpm test:e2e` says Firefox can't start because a library is
missing, install them with `pnpm exec playwright install-deps firefox` (needs administrator rights; Debian and Ubuntu),
or install the library named in the error with your package manager. macOS and Windows need nothing extra. On WSL, see
below.

### WSL

The app is developed under WSL (Windows Subsystem for Linux) too. Two things differ there:

- **Firefox needs `libasound.so.2`,** which WSL's Ubuntu doesn't install. With administrator rights:
  `sudo apt install libasound2t64` (`libasound2` before Ubuntu 24.04), or `pnpm exec playwright install-deps firefox`.
  Without them, unpack the package into your home directory and point Firefox at it:

  ```sh
  cd /tmp && apt download libasound2t64
  dpkg -x libasound2t64_*.deb ~/.local/lib/libasound
  export LD_LIBRARY_PATH=~/.local/lib/libasound/usr/lib/x86_64-linux-gnu   # e.g. in ~/.bashrc
  ```

  Chromium needs several more libraries, which is why the tests use Firefox only.
- **A checkout on a Windows drive** (`/mnt/c`, `/mnt/d`…) doesn't pass file changes to Linux file watchers, so the dev
  server switches to polling there by itself (`vite.config.ts`). That works, but slower; a checkout in the Linux file
  system (under `~`) is faster.

### Commands

```sh
pnpm install        # also downloads Playwright's Firefox
pnpm dev            # dev server
pnpm test           # unit tests (about 1 s; skips the slow research search)
pnpm test:all       # every test, including the research search (about 15 s)
pnpm test:research  # only the research search
pnpm test:e2e       # browser smoke tests with Playwright in Firefox (about 30 s)
pnpm test:e2e:built # the same, against the built site under its subpath, with its Content Security Policy (about 45 s)
pnpm research       # regenerate docs/research from the current catalog
pnpm build          # typecheck + production build of the app
pnpm build:site     # the GitHub Pages site in dist: documentation pages at the root, the app in app/
pnpm preview:site   # serve it at http://localhost:4173/hex-trak-designer/
pnpm docs:dev       # dev server for the documentation pages (site/)
node scripts/site-screenshots.mjs  # the front page's screenshots of the example layout (site/public/)
pnpm lint
```
