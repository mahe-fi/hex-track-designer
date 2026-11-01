# Browser-based OpenSCAD customizer on GitHub Pages — implementation plan

Nov 1, 2026 · @Markus Heikkilä

## Goal and architecture

Build a static GitHub Pages site where anyone can open a model page, adjust its OpenSCAD Customizer parameters, preview the result in 3D, and download an STL. OpenSCAD runs in the browser as WebAssembly, so the site needs no server. Each model is also published on Printables with default STLs and a link to its customizer page.

**In scope**

- One repo, many models. Adding a model means adding a folder: a `.scad` file and a `meta.yaml`.
- Static site, built and deployed by GitHub Actions to GitHub Pages.
- Rendering runs in a Web Worker using a pinned OpenSCAD WASM build with the Manifold backend.
- Parameter UI generated from standard OpenSCAD Customizer comments, so the same `.scad` file also works in desktop OpenSCAD.
- Shareable URLs: the parameter values are encoded in the query string.
- CI uses native OpenSCAD to produce the Printables upload bundle: default STLs, a thumbnail and the `.scad` file.

**Non-goals for v1**

- No in-browser code editor (OpenSCAD Playground already covers that).
- No user accounts, server-side rendering or analytics backend.
- No automated publishing to Printables. Printables has no public upload API, so uploading stays manual.
- No 3MF with embedded print profiles. STL first, 3MF optional later.

**Runtime flow:** the page loads `params.json` for the model, generated at build time. It renders the form, applies defaults merged with any URL overrides, and sends `{scad, params}` to a worker. The worker starts a fresh OpenSCAD WASM instance and mounts the model files and libraries into the Emscripten FS. It runs `callMain` with `-D` overrides and `-o /out.stl`, then returns the STL bytes and the log. The page shows the STL in three.js and offers a download.

&#91;embedded content: architecture · build time and runtime\]

Only the worker does geometry at runtime. CI produces static files for the site and a bundle for the manual Printables upload, and the listing links back to the page.

## Key technical decisions

Every item marked **Verify** must be checked against the pinned OpenSCAD build in Phase 0 before anything else is built on it. These are the points most likely to have changed upstream.

| Topic | Decision | Why / notes |
| --- | --- | --- |
| OpenSCAD WASM source | Pin one prebuilt OpenSCAD WebAssembly *web* build, the same one [openscad-playground](https://github.com/openscad/openscad-playground) fetches (its `build:libs:wasm` script). Vendor it into `vendor/openscad/` with a `VERSION` file and SHA-256 hashes. | Reproducible builds; no hotlinking. **Verify:** current download URL and version string; prefer a snapshot of 2025 or later with Manifold. |
| Build type | Use the single-threaded (non-pthread) build. | GitHub Pages can't set COOP/COEP headers, so `SharedArrayBuffer` is unavailable. If only a threaded build works, fall back to `coi-serviceworker`. **Verify** that no SAB is needed. |
| Geometry backend | Pass `--backend=manifold` (older snapshots: `--enable=manifold`). | 10–100× faster than CGAL for typical prints. **Verify** the flag spelling for the pinned build. |
| Worker model | Use a fresh WASM module instance per render, inside one dedicated worker. Terminate the worker to cancel. | `callMain` is not safely re-entrant, and global state leaks between runs. The playground does the same. |
| Parameter extraction | Extract at **build time** with native OpenSCAD: `openscad --export-format param -o params.json model.scad`. Commit nothing; generate in CI. | No custom parser and exact Customizer semantics. **Verify** the flag in the pinned version. Fallback: run the same export through WASM in Node, or write a small parser for `// [min:step:max]`, `// [a, b, c]` and `/* [Group] */` comments. |
| Parameter injection | Pass one `-D name=value` per changed param. Strings get double-quoted, booleans become `true`/`false`, vectors are serialised as `[a,b,c]`. | Matches OpenSCAD CLI semantics. Validate against the param schema before sending; never pass raw user text unescaped. |
| Libraries | Vendor BOSL2 at a pinned commit, zipped. Unzip into the WASM FS at `/libraries/BOSL2` and set `OPENSCADPATH=/libraries`. Each model declares which libs it needs in `meta.yaml`. | Lazy-load only what a model needs. BOSL2 is BSD-2. |
| Fonts | **No fonts shipped. `text()` is prohibited** in models. | The WASM build has no fonts, and bundling them adds download weight and licence checks. `build-models.mjs` fails the build if any model file (entry or `parts/`) calls `text(` outside comments. BOSL2 helpers that call `text()` internally (`text3d`, `path_text`) go on the same deny list. Labels have to be modelled as geometry or as imported SVG outlines. |
| Frontend stack | Vite + TypeScript, vanilla DOM or Preact (no heavy framework), three.js `STLLoader` + `OrbitControls`. | Small bundle; the WASM (\~10 MB+) dominates anyway. |
| Hosting | GitHub Pages at `https://mahe-fi.github.io/hex-trak-designer/`, deployed from [mahe-fi/hex-trak-designer](https://github.com/mahe-fi/hex-trak-designer) via `actions/deploy-pages`. Vite `base: '/hex-trak-designer/'`. No custom domain. | Pages is already enabled, with GitHub Actions as the source. All asset URLs must be relative to `base`, because the site is served from a subpath. |
| Licensing | Repo code: MIT, under the root `LICENSE`, which is already committed; don't modify it. Models: **CC BY-NC-SA 4.0** in `models/LICENSE`, the same licence used on Printables. Add a README section saying which licence covers which paths. Set `license: CC-BY-NC-SA-4.0` in `meta.yaml` and put a licence header in every `.scad`. Include OpenSCAD's GPL-2.0 notice and a link to the exact source revision of the WASM binary in `/licenses`. | Distributing a GPL binary requires offering its source; a link to the upstream tag/commit satisfies that in practice. |

Alternative considered: the [`openscad-playground` npm package](https://cdn.jsdelivr.net/npm/openscad-playground@2.4.0/README.md) exposes a React component with customizer hooks. That's faster to start with, but it pulls in the full editor UI and React. Evaluate it in Phase 0. If its worker/runner can be imported headless, reuse it instead of writing `worker.ts` from scratch.

## Phase 0 findings from web research

Sources confirm four of the seven Verify items. Two are partly confirmed and one is still open, and all three need a hands-on check in Phase 0. Researched 1 November 2026. Because the GitHub repos themselves couldn't be opened, the findings below come from mailing lists, issue threads, npm and openscad.org.

| Item | Status | Finding | Still to check in Phase 0 |
| --- | --- | --- | --- |
| WASM source | Confirmed | Official dev-snapshot builds are published at `files.openscad.org/snapshots/` with names like `OpenSCAD-2025.10.08.wasm28095-WebAssembly-web.zip`, each with a `.sha512` file next to it ([example hash file](https://files.openscad.org/snapshots/OpenSCAD-2025.10.08.wasm28095-WebAssembly-web.zip.sha512)). The [downloads page](https://openscad.org/downloads.html) lists WEB and NODE packages. | Pick the newest snapshot. Use the WEB zip in the browser and the NODE zip for the smoke test and parameter export. |
| Fonts in WASM | Confirmed: not included | The [downloads page](https://openscad.org/downloads.html) says the WASM build has no fonts, preview or GUI. You have to ship fonts and `fonts.conf` yourself, as the plan already says. | None. Fonts aren't shipped and models must not use `text()`. |
| Backend flag | Confirmed | `--backend=manifold` replaced `--enable=manifold` in Oct 2024 ([list](https://lists.openscad.org/empathy/thread/D6KV3ZLXHLBHSITSQ5GPUZUKHURU4ABE)). Since Aug 2025, Manifold is the **default** in dev snapshots ([list](https://lists.openscad.org/empathy/thread/TMJEJCZINIJNYJX2YF7IDNBAPQY66KIF)). | Still pass `--backend=manifold` explicitly; it does no harm and documents intent. Note that `minkowski()` still goes through CGAL. |
| Param export | Partly confirmed | `--export-format param -o x.param.json` works in nightlies ([#5707](https://github.com/openscad/openscad/issues/5707)) but is missing from `--help`. A third-party tool reports it in the 2026.09.27 snapshot and not in 2021.01 ([apothecary #36](https://github.com/quaternionmedia/apothecary/pull/36)). | The output **schema** is undocumented. Dump it for a fixture that uses every widget type and write the TS type from the real output. The npm playground's `Parameter` type (name, caption, group, type, initial, min, max, step, options) is probably the same shape. |
| CI native binary | Confirmed | The 2021.01 stable release rejects `param` ("Unknown --export-format option"), so CI must use a **dev-snapshot AppImage**, not apt's `openscad`. | Pin the AppImage to the same snapshot date as the WASM. |
| No SharedArrayBuffer needed | Likely, not confirmed | The official playground is deployed to `ochafik.github.io/openscad2`, which is GitHub Pages and can't set COOP/COEP headers ([README](https://github.com/openscad/openscad-playground)). That points to the web build being single-threaded. | Check `crossOriginIsolated === false` on the deployed page and confirm renders still work. If they don't, add `coi-serviceworker`. |
| Reuse playground runner | Open | The [`openscad-playground` npm package](https://cdn.jsdelivr.net/npm/openscad-playground@2.4.0/README.md) is React-only. It needs WASM, BrowserFS and model-viewer hosted under `public/`, and exposes customizer props and a `useOpenSCAD` hook. A headless worker export isn't documented. | Look through its `dist/` for an importable runner. If there is none, write your own `worker.ts`. |
| Parameter-set JSON | Confirmed | The **Download .json** button should write `{"parameterSets": {"<name>": {...}}, "fileFormatVersion": "1"}`, which loads with `-p file.json -P <name>` ([manual](https://files.openscad.org/documentation/manual/Customizer.html)). Values are stored as strings. | None. |

**Alternatives on npm worth one look:** `@kreijstal/openscad-wasm` is the 2026.07.26 snapshot with Manifold, fonts and lib3mf already bundled, but it has a single maintainer and is GPL-3.0-or-later. `@loumalouomega/openscad-wasm` is Node-only, about 24 MB, and its output is byte-identical to native. Both are listed on [npm](https://www.npmjs.com/search?q=openscad). Default to the official snapshot zip for provenance and licence clarity.

## Repo layout and model contract

Models live in `models/<slug>/`. Everything else is shared, and the build discovers models by globbing that folder.

```
hex-trak-designer/
├─ LICENSE                 # MIT, already committed — don't modify
├─ models/
│  ├─ LICENSE              # CC BY-NC-SA 4.0 full text
│  └─ parametric-box/
│     ├─ model.scad          # entry file, Customizer-annotated
│     ├─ meta.yaml           # title, license, printables URL, libs, presets
│     ├─ parts/*.scad        # optional local includes
│     └─ images/*.jpg        # optional gallery images
├─ app/
│  ├─ index.html            # model gallery
│  ├─ model.html            # single customizer page template
│  ├─ src/
│  │  ├─ main.ts            # page bootstrap, URL state
│  │  ├─ form.ts            # params.json -> form controls
│  │  ├─ render-client.ts   # worker lifecycle, cancel, timeouts
│  │  ├─ worker.ts          # loads WASM, mounts FS, callMain
│  │  ├─ viewer.ts          # three.js STL viewer
│  │  └─ params.ts          # schema types, -D serialisation, validation
│  └─ vite.config.ts
├─ vendor/                 # git-ignored except VERSION + hash files
│  ├─ openscad/            # openscad.js + openscad.wasm, VERSION, SHA512SUMS
│  └─ libs/BOSL2.zip
├─ scripts/
│  ├─ fetch-vendor.mjs     # downloads + verifies pinned vendor files
│  ├─ build-models.mjs     # lint, params.json, model zip, page per slug
│  └─ printables-bundle.sh # default STLs + thumbnail per model
├─ tests/e2e/*.spec.ts     # Playwright
├─ licenses/               # third-party notices (OpenSCAD GPL-2.0, BOSL2 BSD-2)
└─ .github/workflows/{ci.yml,pages.yml,printables.yml}
```

**`model.scad` rules**

- Use standard Customizer syntax only: `/* [Group] */` tabs, `// [min:step:max]` ranges, `// [a, b, c]` dropdowns, and a description comment on the line above.
- All user parameters come before the first module or function. Put `/* [Hidden] */` before internals.
- Use `include <BOSL2/std.scad>` style paths for libraries and relative paths for `parts/`.
- Parameter names must be unique and URL-safe (`[A-Za-z_][A-Za-z0-9_]*`).
- No `text()`, and none of the BOSL2 text helpers. No fonts are available, and the build fails if you use them.
- First lines are a licence header: `// <title> by <author> — CC BY-NC-SA 4.0 — https://creativecommons.org/licenses/by-nc-sa/4.0/`.

**`meta.yaml` schema** (validate with zod in `build-models.mjs`; fail the build on errors)

```yaml
title: Parametric storage box
summary: One-line description for the gallery card
license: CC-BY-NC-SA-4.0
printables_url: https://www.printables.com/model/000000-...   # optional until published
libs: [BOSL2]                      # subset of vendor/libs
render_timeout_s: 60
presets:                           # shown as buttons; also rendered in CI for Printables
  - name: Default
    params: {}
  - name: Gridfinity 2x1
    params: { width: 84, depth: 42 }
```

**Build outputs per model:** `/m/<slug>/index.html`, `/m/<slug>/params.json`, `/m/<slug>/model.zip` (the entry file plus `parts/`, unpacked into the worker FS), and a gallery card on `/`.

## Implementation phases

Work through the phases in order. Each phase ends in a commit (or PR) that passes CI, and no phase starts until the previous one's acceptance criteria hold.

### Phase 0 — Spike: prove WASM rendering (½ day)

- [ ] Add `models/LICENSE` (the full CC BY-NC-SA 4.0 text), the README licence section and `licenses/` third-party notices. Leave the root `LICENSE` untouched.
- [ ] Pick the newest `OpenSCAD-<date>.wasm<build>-WebAssembly-web.zip` (and the matching NODE zip) from `files.openscad.org/snapshots/`. Record the URLs, version and the published SHA-512 in `vendor/openscad/VERSION`.
- [ ] Write `scripts/fetch-vendor.mjs` to download and hash-check the WASM and BOSL2 (pinned commit) into `vendor/`. Vendor binaries are git-ignored and fetched in CI with an Actions cache. Because the repo is public, a binary must never be committed.
- [ ] Node smoke test: instantiate the module, write `cube(10);` to the FS, `callMain(['/in.scad','-o','/out.stl','--backend=manifold'])`, read the STL, assert it is non-empty.
- [ ] Repeat the smoke test with a BOSL2 `cuboid(..., rounding=2)` to prove library mounting works.
- [ ] Confirm the build works without `SharedArrayBuffer`. Dump `--export-format param` output for a fixture that uses every widget type, and derive the TS type from it.
- [ ] Evaluate whether `openscad-playground`'s runner is importable headless. Write a decision note in `docs/decisions.md`.

**Accept:** `npm run smoke` passes locally and in CI, and `docs/decisions.md` records the answers to every Verify item.

### Phase 1 — Worker and render client (1 day)

- [ ] `worker.ts`: on `{type:'render', modelZipUrl, libs[], args[]}`, it creates a fresh module, mounts the model and libs, captures stdout/stderr through `print`/`printErr`, and posts `{stl: ArrayBuffer (transferred), log, ms}` or `{error, log}`.
- [ ] Cache fetched zips and the compiled `WebAssembly.Module` inside the worker, so later renders skip the download and compile.
- [ ] `render-client.ts`: one in-flight render at a time. A new request cancels the old one by terminating and respawning the worker. It also enforces `render_timeout_s`.
- [ ] `params.ts`: the type for one entry of `params.json`, `toDefines(values, schema)` (escaping and validation), and URL encode/decode.

**Accept:** unit tests (Vitest) for `toDefines` covering numbers, strings with quotes, booleans, vectors and out-of-range clamping. A dev page renders the fixture model in under 5 s on a laptop, and cancelling mid-render leaves no zombie worker.

### Phase 2 — Customizer page (1–2 days)

- [ ] `form.ts` generates controls from `params.json`. Ranges become a slider with a number box, option lists a select, booleans a checkbox, strings a text input, vectors one number box per element. Groups become collapsible sections, and descriptions become help text.
- [ ] The model re-renders automatically 600 ms after the last change (debounced). There is also a manual **Render** button, and a toggle to turn auto-render off for heavy models.
- [ ] `viewer.ts`: STL in three.js with orbit controls, auto-fit camera, a build-plate grid, and the bounding-box dimensions in mm shown in a corner.
- [ ] Presets from `meta.yaml` appear as buttons. **Reset to defaults** and **Copy share link** buttons.
- [ ] **Download STL** names the file `<slug>-<short-hash-of-params>.stl`. **Download .json** exports the parameter set in OpenSCAD's own format so it can be loaded with `-p` in desktop OpenSCAD.
- [ ] States: first-load progress (WASM download), rendering spinner with elapsed time, and an error panel showing the OpenSCAD log tail.
- [ ] Links back to the Printables listing (`printables_url`) and to the raw `.scad` file.

**Accept:** the Playwright test in the Testing section passes, the page works on mobile Safari/Chrome at 390 px wide, and Lighthouse accessibility scores ≥ 90.

### Phase 3 — Multi-model build and gallery (½–1 day)

- [ ] `build-models.mjs` globs `models/*/meta.yaml`, validates it, lints the model files (rejecting any text() call), runs native OpenSCAD to produce `params.json`, zips the model folder, and emits the per-model page through Vite's multi-page input.
- [ ] The gallery index shows cards with a thumbnail (from CI), title, summary and an **Open customizer** link.
- [ ] Add an Open Graph image and title per model page, so Printables comments and social links preview well.

**Accept:** adding a second model folder needs no code changes, and both models deploy and render on the live site.

### Phase 4 — Printables bundle (½ day)

- [ ] `printables-bundle.sh` renders each preset with native OpenSCAD to STL, plus a 1200×900 PNG (`--render --imgsize --autocenter --viewall --colorscheme`). It writes `dist-printables/<slug>/` containing the STLs, `thumb.png`, `model.scad` and a generated `description.md`.
- [ ] `description.md` template: summary, a **Customize in your browser** link to the Pages URL, the preset list, the license, and "also works in desktop OpenSCAD".
- [ ] The workflow uploads `dist-printables/` as an Actions artifact. Uploading to Printables stays manual.

**Accept:** downloading the artifact gives everything needed to create or update a Printables listing in about 5 minutes.

### Phase 5 — Hardening (optional)

- [ ] Add a service worker that caches the WASM and libs, so repeat visits are instant and work offline.
- [ ] Add 3MF export (`-o out.3mf`) as a second download button.
- [ ] Add a render-time budget warning when the previous render took longer than 20 s.

## CI/CD

There are three workflows. Pages deploys only from `main`, and only after the same checks CI runs have passed.

| Workflow | Trigger | Steps |
| --- | --- | --- |
| `ci.yml` | PRs, pushes | Install Node LTS, restore the `vendor/` cache keyed on `VERSION` files, `fetch-vendor`, install native OpenSCAD, `build-models`, `vite build`, Vitest, Playwright (Chromium) against `vite preview`. |
| `pages.yml` | push to `main`, manual (`workflow_dispatch`) | Same build, then `actions/upload-pages-artifact` and `actions/deploy-pages`. Permissions: `pages: write`, `id-token: write`. Concurrency group `pages`, cancel-in-progress. |
| `printables.yml` | manual, tags `model/<slug>/v*` | Run `printables-bundle.sh` for all models or the tagged one, and upload `dist-printables/` as an artifact. |

**Native OpenSCAD in CI:** use the dev-snapshot AppImage from the same snapshot date as the WASM. Stable 2021.01 and the Ubuntu apt package are too old for `--export-format param` and Manifold). Run it under `xvfb-run` for PNG export. Cache the AppImage. If native and WASM versions differ, add a CI check that renders each preset with both and compares the triangle count and bounding box within a tolerance, so `params.json` can't drift from what the browser renders.

**Preconditions (already done by Mahe):** the repo is public with an MIT `LICENSE` at the root, and Pages is set to deploy from GitHub Actions. The agent doesn't change repository settings, visibility, Pages configuration or the root `LICENSE`. If a deploy fails on permissions or configuration, it stops and reports instead of working around the problem.

**After the first deploy:** open `https://mahe-fi.github.io/hex-trak-designer/`, render each model, and confirm it works with `crossOriginIsolated === false`. That closes the last Phase 0 item. Record the result in `docs/decisions.md`.

## Testing, risks and agent rules

**Tests that gate merges**

- Vitest: `params.ts` (serialisation, URL round-trip, validation) and the `meta.yaml` schema.
- Node smoke: WASM renders `cube`, BOSL2 and `text()` fixtures.
- Playwright: open `/m/fixture-box/`, wait for the first render, change `width` from 60 to 80, wait for the re-render, and assert the bounding-box readout's X grows by 20 ± 0.1 mm. Click **Download STL** and assert the file is over 1 KB and starts with a binary STL header. Then load a share URL with params and assert the form shows those values.
- Fixture model `models/fixture-box/` is excluded from the gallery with `hidden: true` in its meta.

**Risks**

| Risk | Mitigation |
| --- | --- |
| Upstream WASM URL or flags change | Vendor and pin with hashes; Phase 0 records the verified flags in `docs/decisions.md`. |
| First load is slow (WASM \~10 MB+, plus BOSL2) | Show a progress bar, serve compressed files (Pages serves gzip), cache with a service worker in Phase 5, and load BOSL2 only when `libs` lists it. |
| Heavy models freeze mobile browsers | Rendering already runs in a worker; also enforce the timeout and an auto-render off toggle, and mention the desktop OpenSCAD fallback in the error message. |
| Native (params) and WASM (render) versions disagree | Parity check in CI (CI/CD section). |
| WASM memory limit on large models | Log a clear "out of memory" message and suggest lowering `$fn` (expose `$fn` as a parameter in heavy models). |

**Project settings**

- Repo: [mahe-fi/hex-trak-designer](https://github.com/mahe-fi/hex-trak-designer), public. The root `LICENSE` (MIT) is already committed; don't modify it.
- GitHub Pages is already enabled with **GitHub Actions** as the source. Site URL: `https://mahe-fi.github.io/hex-trak-designer/`, Vite `base` `/hex-trak-designer/`, no custom domain.
- Models are CC BY-NC-SA 4.0, in `models/LICENSE` (the agent adds this). No fonts, no `text()`.

**Rules for the implementing agent**

- Finish phases in order; commit at each acceptance point with a short message. Don't start Phase 2 UI polish before Phase 1 tests pass.
- Don't guess OpenSCAD flags or URLs: run the binary (`--help`, `--version`) and record the results in `docs/decisions.md`.
- Don't commit vendor binaries; commit only their `VERSION` and hash files.
- Keep dependencies minimal: Vite, TypeScript, three, zod, yaml, fflate (unzip in the worker), Vitest, Playwright. Ask before adding a UI framework.
- Never `eval` or interpolate user input into SCAD source; parameters reach OpenSCAD only through validated `-D` defines.
- Write a README covering: adding a model, running locally (`npm run dev`), the release flow to Printables, and the one-time Pages setup.
