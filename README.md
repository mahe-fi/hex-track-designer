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

The tools are listed below. On Linux, `pnpm install` may warn that the host is missing libraries for the browsers; the
install still succeeds, and only the browser tests need them (see the system libraries below, and WSL).

### Tools

| Tool | Needed for | How to get it |
|---|---|---|
| **Git** | everything | your system's usual way |
| **Node.js**, the major version in `.nvmrc` | everything | any installer or version manager; most version managers read `.nvmrc` |
| **pnpm**, the version in `package.json` (`packageManager`) | installing, scripts | `corepack enable pnpm` (Corepack comes with Node 24), or pnpm's own installer |
| **Playwright's Firefox, Chromium and WebKit** | browser tests (Firefox also for the figure scripts) | automatic: `pnpm install` downloads them (`postinstall`); again by hand with `pnpm exec playwright install firefox chromium webkit` |
| **GitHub CLI** (`gh`), recommended | pull requests and CI checks from the command line, which AI agents use (AGENTS.md) | [cli.github.com](https://cli.github.com), then `gh auth login` |

Only pnpm is used: no npm or yarn lockfile is kept.

**The browsers' system libraries (Linux only).** Playwright's browsers need shared libraries a desktop system normally
has, but a minimal server or container may lack; WebKit needs the most (GStreamer, GTK and more). If `pnpm test:e2e`
says a browser can't start because libraries are missing, install them with `pnpm exec playwright install-deps`
(needs administrator rights; Debian and Ubuntu), or install the libraries named in the error with your package manager.
macOS and Windows need nothing extra. Without administrator rights, see WSL below.

### WSL

The app is developed under WSL (Windows Subsystem for Linux) too. Two things differ there:

- **The browsers need libraries WSL's Ubuntu doesn't install.** With administrator rights,
  `pnpm exec playwright install-deps` installs them all. Without them, download the packages and unpack them into your
  home directory. On Ubuntu 22.04 these were missing (package names change between releases: `libasound2t64` from
  24.04, for example; `pnpm exec playwright install-deps --dry-run` and the error messages name what's needed):

  | Browser | Packages |
  |---|---|
  | Firefox | `libasound2` |
  | Chromium | `libnss3 libnspr4` |
  | WebKit | `libatomic1 libavif13 libenchant-2-2 libevent-2.1-7 libflite1 libgstreamer-plugins-base1.0-0 libgstreamer-gl1.0-0 libgstreamer-plugins-bad1.0-0 libharfbuzz-icu0 libhyphen0 libmanette-0.2-0 libopus0 libwebpdemux2 libwebpmux3 libxslt1.1 libgles2`, and what those need: `libaom3 libaspell15 libdav1d5 libevdev2 libgav1-0 libgudev-1.0-0 libhunspell-1.7-0 liborc-0.4-0 libva-drm2 libva2 libyuv0 libabsl20210324` |

  ```sh
  mkdir -p /tmp/debs && cd /tmp/debs && apt download libasound2 libnss3 libnspr4   # and WebKit's list
  for f in *.deb; do dpkg -x "$f" ~/.local/lib/browser-libs; done
  export LD_LIBRARY_PATH=~/.local/lib/browser-libs/usr/lib/x86_64-linux-gnu:~/.local/lib/browser-libs/lib/x86_64-linux-gnu   # e.g. in ~/.bashrc
  ```

  Firefox and Chromium then start. WebKit needs two more steps: its start script replaces `LD_LIBRARY_PATH` with its own
  folders, so link the libraries into its folder, and Playwright's check before starting it looks for the libraries of
  the windowed WebKit too, which the headless tests don't use, so turn that check off:

  ```sh
  for f in ~/.local/lib/browser-libs/{usr/,}lib/x86_64-linux-gnu/*.so*; do
    ln -sf "$f" ~/.cache/ms-playwright/webkit-*/minibrowser-wpe/sys/lib/
  done   # again after a Playwright update brings a new WebKit
  export PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1   # e.g. in ~/.bashrc
  ```

  Instead of exporting the two variables, you can put them in a file `.env` in the checkout (each worktree needs its
  own), which the browser tests read; git ignores it. It may set only these two, and the tests stop if it sets anything
  else. Write the paths out in full, as `~` isn't expanded there:

  ```sh
  LD_LIBRARY_PATH=/home/you/.local/lib/browser-libs/usr/lib/x86_64-linux-gnu:/home/you/.local/lib/browser-libs/lib/x86_64-linux-gnu
  PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1
  ```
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
