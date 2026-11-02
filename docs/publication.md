# Going public: publication plan

What has to happen before the repository `mahe-fi/hex-trak-designer` goes public, and the GitHub Pages site it opens
with. This is phase 6 of [`PLAN.md`](PLAN.md); it comes before the OpenSCAD customizer (phase 7), which adds its pages to
the same site.

**The site's focus from the start: the designer app and documentation of the track systems.** The documentation is
the site's front page, the app sits under `/app/`, and the customizer joins later under its own path (6.7 moves them
there; 6.6 built the frame with the app at the root).

## Where things stand (2026-11-01)

| | State |
|---|---|
| Visibility | private |
| Licence | none: no `LICENSE` file, GitHub detects none |
| GitHub Pages | not enabled |
| Dependabot | 9 alerts on `main` (2 critical, 1 high, 6 moderate), reported on push |
| Branches on GitHub | 14, most of them merged |
| Commit author | the owner's personal address on every commit of the owner's (638) |
| Third-party documents | none on GitHub. The HEX TRAK deck PDF was removed from the history on 2026-10-31 (linked instead). It survives locally in the `cad-freecad-models` branch of the Windows worktree and in an old agent checkpoint ref; the other stale local branches that held it were deleted on 2026-11-01 |
| Machine-specific paths in docs | removed on 2026-11-01 (README has a Tools and a WSL section instead) |

## Decisions (2026-11-02)

- **Copyright holder:** Markus Heikkilä, on the code's MIT licence and the models' CC BY-NC-SA 4.0 licence.
- **Contributions:** issues and pull requests are both welcome; pull requests follow the rules in AGENTS.md.
- **Documentation pages (6.7):** built with VitePress. Version 2 (alpha, pinned to 2.0.0-alpha.21), chosen on
  2026-11-02 because VitePress 1.6.4 depends on Vite 5, whose known vulnerabilities fail `pnpm audit`.
- **Order of the preparation:** 6.4, then 6.3, 6.6, and 6.5 with 6.7, each its own pull request. Wording that depends on
  the answers to 6.1 (the credit, the name) waits for them.
- **Front page:** visitors land on the documentation, which explains HEX TRAK and links to the designer at `/app/`,
  rather than straight in the app. Made in 6.7, with the content.

## Who does what

Contacting people, changing repository settings and making the repository public are the **owner's**. An agent drafts,
checks and prepares, and stops at those steps; it never changes visibility, settings or the licence on its own.

## Milestones

### 6.1 Contact HEX TRAK's creators

The app carries the HEX TRAK name and is built on its geometry and tile set, so ask before publishing.

- **Whom:** the system was originated by Justin (TableTopRailroad YouTube channel) and developed with Train Trax UK, who
  sell the modules; the deck the app is built from is Terry Moore's *Hex-TRAK Introduction*, published by NTRAK. Sources
  and links in [`background/README.md`](background/README.md).
- **What to ask:**
  - Is it fine to publish a free, open-source planner named *HEX TRAK Designer*, or would they prefer another name or
    wording (for example "a planner for HEX TRAK modules")?
  - How would they like to be credited, and what should the app link to (Train Trax UK's HEX TRAK page, the deck, the
    Facebook group)?
  - Is it fine that the tile catalog and the geometry checks follow the deck (slide references in code and docs)?
  - Is the Z scale (Rokuhan) variant, a 220 mm hex, all right to call HEX TRAK, or should it have its own name?
  - Would they like to hear when it's public, or link to it?
- **How:** an agent drafts the message; the owner sends it. Record the answers (date, who, what was agreed) in
  `background/README.md`.
- **If there is no answer:** the owner decides how long to wait, and whether to publish with a clear credit and
  disclaimer or under a neutral name. A name change touches the README, the page title and the PDF export.

### 6.2 History and branches

Everything reachable on GitHub becomes public, on every branch, so the history is reviewed, not only the latest commit.

- **Branches on GitHub:** delete the merged ones. Decide for each unmerged one (`cad-freecad-models`, `docs-sources`,
  `rename-designer`) whether it goes public as it is, gets merged first, or is deleted.
- **Local refs that still hold the deck PDF:** reset the Windows worktree's `cad-freecad-models` to
  `origin/cad-freecad-models` (the only difference is the PDF; check the worktree has no uncommitted work first), and
  delete the old agent checkpoint ref. Neither is on GitHub, but neither should ever be pushed.
- **Commit email:** keep the owner's personal address in the history, or rewrite the history once to GitHub's noreply
  address. Rewriting means a one-time force-push of every branch, an explicit exception to the rule in AGENTS.md, and must
  happen before going public; afterwards it can't be taken back. From now on, commit with whichever address is chosen.
- **Final scan of everything on GitHub:** every file ever committed (PDFs, images, CAD files, archives), strings that
  look like keys or tokens, email addresses and other personal data, and large files. The CAD branch's STL and FreeCAD
  files are the owner's own models; the images under `docs/` are generated by the repository's scripts.

### 6.3 Licences and notices

✔ Done 2026-11-02.

- **Code:** MIT, in the root `LICENSE`, © 2026 Markus Heikkilä; `package.json` says `"license": "MIT"`.
- **Models:** `models/` (with its own `LICENSE`) and the templates and guides in `test-fit/` under CC BY-NC-SA 4.0. The
  README says which licence covers which paths; the curve guide's header names the copyright holder.
- **Dependencies:** checked at build time, so CI's build checks them: a Vite plugin (`scripts/thirdPartyNotices.ts`)
  collects the packages the bundle really contains and fails the build on a licence outside the allowlist (MIT, ISC,
  BSD-2/3-Clause, Apache-2.0, 0BSD, Zlib; SPDX `OR` needs one allowed, `AND` all). Today: 24 packages, all MIT except
  `pako` (MIT AND Zlib) and `dompurify` (MPL-2.0 OR Apache-2.0); `rgbcolor` is `MIT OR SEE LICENSE IN FEEL-FREE.md`.
  Dev-only tools never reach the site, so they aren't checked.
- **Notices in the published site:** the same plugin writes `third-party-notices.txt` (each package's name, version,
  licence and licence file) beside the app. The app's About dialog (the ? button at the end of the toolbar) links to it,
  and a built-site browser test checks it is served.
- **Trademarks:** the disclaimer is in the README and the About dialog. HEX TRAK, KATO, Unitrack, Rokuhan and Märklin are
  their owners' names, and the project is not affiliated with any of them. Piece dimensions are facts taken from their
  published catalogs; their documents stay out of the repository (AGENTS.md).
- **Waiting for 6.1:** the About dialog's credit ("HEX TRAK was originated by Justin (TableTopRailroad) and developed
  with Train Trax UK…") is a first wording, to change to what HEX TRAK's creators ask for.

### 6.4 Security review and hardening

✔ Done 2026-11-02. The app runs entirely in the browser with no server, so the review was about untrusted input, the
dependencies and the build.

- **Code:**
  - Layout files and the autosaved layout are untrusted input. `readDoc` checks every field and caps sizes: at most
    5,000 tiles and ramps, hex coordinates within ±1,000, ids of at most 100 characters, values quoted in notes cut to 40
    characters, and at most 20 notes. Its work grows in step with the file (sets instead of nested searches).
    Files over 5 MB are refused before they are read. Tests with hostile files are in `document.test.ts` and
    `persistence.test.ts`.
  - No `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `new Function` in the app. Layout names and other texts are
    shown as text; the PDF drawing escapes the labels it puts in its SVG.
  - A Content Security Policy as a `<meta>` tag in the built page (`vite.config.ts`; GitHub Pages can't send headers):
    scripts, styles, fonts and connections from the site only, images also from `data:` and `blob:`, no plugins.
    The dev server leaves it out, as hot reloading needs inline scripts. `pnpm test:e2e:built` runs the browser tests
    against the production build, and every browser test fails on anything the policy blocks.
  - Nothing is sent anywhere: no analytics, no cookies, no outside connections; layouts stay in the browser's storage.
    The README says so in 6.5.
- **Dependencies and build:**
  - The last Dependabot alert (minimatch, through eslint) is fixed with a pnpm override; `pnpm audit` runs in CI.
  - The lockfile is installed frozen in CI, and only esbuild may run install scripts (`onlyBuiltDependencies`).
  - GitHub Actions are pinned to commit hashes, and every workflow declares `contents: read` unless it needs more.
  - CodeQL code scanning for JavaScript and TypeScript (`.github/workflows/codeql.yml`), on pushes to `main`, pull
    requests and weekly. It is skipped while the repository is private, where code scanning isn't available.
- **`SECURITY.md`:** report privately through GitHub's private vulnerability reporting, which the owner turns on in 6.8.

### 6.5 Documentation for outside readers

- **README:** what the app is (with a screenshot), credit to HEX TRAK's creators as agreed in 6.1, the trademark
  disclaimer, how to run it, the licences, privacy, and the contribution policy.
- **Contribution policy:** a `CONTRIBUTING.md`, or a line saying contributions aren't taken (for now). Issue templates if
  issues are open.
- **Review every document** (`docs/`, AGENTS.md, CLAUDE.md, the CAD branch's `.claude/` and `.agents/`) for anything
  written only for the owner or an agent that reads oddly in public, personal details, and links to private places.
  AGENTS.md and CLAUDE.md stay: they describe how the project is developed.
- **On GitHub:** the repository description, topics and homepage URL.

### 6.6 GitHub Pages site

✔ Done 2026-11-02: the site's frame, ready to go live the moment the repository is public (Pages needs a public
repository on the current plan).

- **Layout of the site** at `https://mahe-fi.github.io/hex-trak-designer/`:
  - `/` the designer app, as it runs today;
  - `/docs/` the documentation pages (VitePress, sources in `site/`), a home page for now; 6.7 writes the content. The
    pages sit directly in `docs/`, without subfolders, because their link back to the app is the relative `../`;
  - later `/models/` for the OpenSCAD customizer (phase 7), which the customizer plan had at the root.
  6.7 swaps the first two: the documentation becomes the front page and the app moves to `/app/`.
- **Build:** `pnpm build:site` builds the app with `SITE_BASE=/hex-trak-designer/` (Vite's `base`) and the documentation
  pages into `dist/docs`. `.github/workflows/pages.yml` runs it when CI has passed on `main`, on the commit CI checked,
  and deploys `dist` with `actions/deploy-pages` (pinned actions, `pages: write` only in the deploy job). It is skipped
  while the repository is private; it can also be started by hand.
- **Links between them:** the app's About dialog links to the documentation and the notices; the documentation's header
  and home page link back to the app ("Open the designer"), and its footer to its own notices
  (`docs/third-party-notices.txt`, for Vue and VitePress) and the licences.
- **Checks:** `pnpm test:e2e:built` (in CI) builds the whole site and runs every browser test against it under
  `/hex-trak-designer/`, so a wrong `base` or a broken asset path fails CI, not the live site. One test follows the
  links from the app to the documentation and back.
- **Not covered by the Content Security Policy:** the documentation pages. VitePress puts inline scripts in every page,
  and the pages show only our own text, so the policy stays on the app, where layout files come in.

### 6.7 Site content: documenting the track systems

Documentation for people building layouts, not for developers. It draws on what `docs/` already holds (written for
planning), rewritten for that reader.

- **What HEX TRAK is**, with the credit and links agreed in 6.1, and how the designer helps.
- **Each track system the app supports:** KATO N first; Rokuhan Z once it is in the app. For each: hex size, lanes,
  tracks and curves, the tile catalog with pictures, the parts list and packs, what is stock track and what is printed.
- **Building the tiles:** the printed parts (tile, ramp spacers, level supports, curve guides) from
  [`tile-design.md`](tile-design.md) and [`multi-level.md`](multi-level.md), with links to the models once phase 7 exists.
- **Using the designer:** placing, levels and ramps, the parts list, PDF export, saving and importing layouts.
- **Format:** Markdown in the repository, built into static pages by the Pages workflow. Which tool builds them is
  decided in this milestone; keep it small and in the same Vite and pnpm setup. Pictures are generated from the app's
  own code where possible (as the research galleries are), so they stay right when the catalog changes.
- **The documentation becomes the front page** (decided 2026-11-02): the pages move from `/docs/` to the site root and
  the app from the root to `/app/`, so `https://mahe-fi.github.io/hex-trak-designer/` opens on what HEX TRAK is, with
  the designer one click away. What changes:
  - the app is built with `base` `<site>/app/` into `dist/app`, the pages with `base` `<site>/` into `dist`, the pages
    first (each build empties its own output folder);
  - the links: "Open the designer" goes to `/app/` through the site base (VitePress's `withBase`, not a relative
    `../`), the About dialog's "Documentation" to the site root, and the footer's notices link through the base too, so
    the pages can have subfolders (`kato-n/`, `building/`…);
  - a `pnpm preview:site` script that serves the whole of `dist` under the site path, used by `pnpm test:e2e:built`,
    whose app tests then start from `/app/`;
  - the e2e test of the links, the layout described in 6.6, the README.
- **Done when** a builder who has never seen the repository can learn the system and start a layout from the site.

### 6.8 Repository settings and going public (owner)

An agent prepares this list as a checklist; the owner works through it.

1. Rulesets for `main` and `z-scale`: changes only through pull requests, CI must pass, no force-push, no deletion.
2. Secret scanning with push protection, Dependabot alerts and security updates, private vulnerability reporting, and
   CodeQL default setup or the workflow from 6.4.
3. Actions: the default `GITHUB_TOKEN` read-only, approval needed before workflows from forks run.
4. Features: issues on or off as the contribution policy says; wiki and projects off.
5. Make the repository public, then enable GitHub Pages with GitHub Actions as the source; the workflow from 6.6
   deploys the site.
6. After going public: open the repository and the site (app and documentation) while logged out, check that only the intended branches are
   visible, and read the secret scanning results.

Done when the repository is public, the site is live with the app and the documentation, the checklist is complete,
and the HEX TRAK credit is as agreed in 6.1.
