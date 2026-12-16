# Rules for agents working on this project

## Git workflow

- The repository is on GitHub: https://github.com/mahe-fi/hex-track-designer (remote `origin`). The default branch is
  **`main`** (renamed from `master` on 2026-10-22).
- **Work on a branch, never directly on `main`.** Name it after the work, e.g. `m6-persistence`.
- **Give each branch its own worktree**, outside the main checkout. Where worktrees live depends on the developer's
  setup; a sibling directory works, e.g. `git worktree add -b m6-persistence ../hex-track-designer-worktrees/m6-persistence
  main`. The main checkout stays on `main` for the user. Run `pnpm install` in a new worktree before testing. After the
  branch is merged, remove it with `git worktree remove <path>`, delete the local branch and run `git fetch --prune`;
  GitHub deletes the merged branch itself. Never delete `z-scale` or `t-gauge`: until their rulesets are in place,
  GitHub deletes them too after a pull request from one is merged, so push it back from the local copy if it's gone.
- **Merge into `main` only after the user explicitly says to.** Finished work, passing tests, or permission
  given for an earlier merge do not count. Ask, then wait.
- Commit in meaningful, self-contained steps. Each commit should typecheck and pass the tests on its own.
- **Pushing:** feature branches may be pushed to `origin` freely. Push `main` only when the user asks. Never force-push.
  GitHub is reached over SSH (the user's git config rewrites `https://github.com/` to `git@github.com:`).
- **Z scale and T gauge work go through long-lived branches from `main`:** `z-scale` for Z scale, `t-gauge` for T gauge
  (issue #67). For either one, called the *scale branch* here:
  - Branch each piece of its work from the scale branch, in its own worktree as above, and open its pull request against
    the scale branch, not `main`. Merge into the scale branch only after the user says so, as for `main`.
  - N scale work carries on in branches from `main`, as before.
  - Keep the two in step by merging `main` into the scale branch through a pull request from `main` (or from a branch
    of the scale branch with `main` merged in, when conflicts need fixing), when the user asks or before a pull request
    that needs the latest `main`. A merge commit; never rebase a scale branch, never force-push it.
  - A scale branch is merged into `main` whenever it has changes that would benefit work in `main`, and only when the
    user asks. Resolve conflicts in the scale branch first: merge `main` into it, fix any conflicts there and check it
    passes, then merge it into `main` through a pull request (a merge commit; the scale branch stays for the next work).
  - Scale branches change only through pull requests, as `main` does (rulesets in `.github/rulesets/`).

## Code

- **Testable:** keep logic (geometry, catalog, parts list, layout state) in plain functions with no UI or browser
  dependencies. UI components call that logic; they don't contain it.
- **Clean, modular structure:** small modules with one job each, grouped by area (`geometry/`, `catalog/`, `bom/`,
  `state/`, `ui/`). Follow the existing layout before inventing a new one.
- **Human-readable:** clear names, plain control flow, no clever tricks. Match the style of the surrounding code.
- **Metric units only. No exceptions.** Every length, radius, height, distance and constant in code, tests and docs is
  in millimetres (or metres where that reads better), and grades are fractions or percent. Never use inches, feet or
  any other imperial unit, and never convert to or from them, not even inside a formula or a test. When a source gives
  a figure in imperial units, convert it once, by hand, and write down only the metric result; at most, mention the
  original wording once in `docs/background/` as a citation.
- **Function comments:** give every exported function a short, clear comment saying what it does, including
  units and conventions where they matter (mm, degrees, edge numbering). Explain *why* when the code can't;
  don't restate the code.

## Tests

- **Test logic and corner cases thoroughly; 100% coverage is not the goal.** Spend the effort where mistakes
  are likely: geometry, fit tolerances, rotations and mirroring, rule checks, totals, empty and boundary cases,
  invalid input.
- **Every test must run the real code.** Call the function under test and check its output. Never compute a
  result inside the test itself and assert on that, as if it tested the app. Expected values come from an
  independent source: the Hex TRAK deck, KATO specifications, or a hand calculation written down in the test.
- Name tests after the behaviour they check, so a failure explains itself.
- **Systems in tests:** reference figures for each layout system (hex size, lane spacing, clearances and so on) live
  in `src/testing/systems.ts`, written down from the sources, never imported from the app code. Rules that hold for any
  system run once per system with `describe.each(TEST_SYSTEMS)`; tests of one system's pieces and values name the system
  in their title (for example "bill of materials, Hex TRAK"). `TEST_SYSTEMS` includes a made-up system
  (`src/testing/madeUpSystem.ts`) with every figure different from KATO's, so a KATO number left in shared code fails a
  test. `appSystem(sys)` (`src/testing/appSystems.ts`) gives the system object to test; `systems.ts` imports no app code,
  so the e2e helpers can load it.
- Check UI behaviour that matters (drag and drop, panels, layout at phone width) in a real browser before
  calling the work done. See "Browser checks" below.

## Browser checks

- `pnpm test:e2e` runs the Playwright smoke tests in `e2e/` (Firefox, Chromium and WebKit, about 45 s). It starts its own dev server on port
  5174, so it doesn't clash with the user's server on 5173. Add a test there for new UI behaviour that matters.
  `pnpm test:e2e:built` runs the same tests against the built site, as GitHub Pages serves it: under its subpath, with the
  documentation pages and the Content Security Policy. Run it too when a change loads anything new (a library, a font, an
  image, a worker) or touches paths or the documentation pages. CI runs both. Open pages with relative URLs (`'./'`), so
  tests work under either path.
- The tests run in Firefox, Chromium (Chrome, Edge) and WebKit (Safari). `pnpm install` downloads the browsers; if one
  can't start for a missing library, see "Tools" in README.md. While working, `--project firefox` (or another) runs
  one browser only. WebKit reports the styles of its own drop-down lists as blocked by the Content Security Policy;
  `e2e/helpers.ts` ignores those reports and no others.
- CI runs WebKit in Playwright's Docker image (`mcr.microsoft.com/playwright`), which has the system libraries it needs.
  When Playwright is updated, change the image's version in `.github/workflows/ci.yml` to match; a CI step fails until
  it does.
- A layout can be set up quickly by writing the autosave key `hex-trak-designer/layout` in localStorage (the export file
  format) and reloading; `openWithLayout` in `e2e/helpers.ts` does this.
- Check for console errors (the e2e tests fail on them), and look at screenshots, not just DOM state.

## Project basics

- Tools: see "Tools" in README.md. Package manager: **pnpm** (not npm). Node: the major version in `.nvmrc`.
- **New package versions wait 3 days:** pnpm (`minimumReleaseAge` in `pnpm-workspace.yaml`) and Dependabot (`cooldown`
  in `.github/dependabot.yml`, for npm packages and GitHub Actions alike) skip versions younger than that; keep them all
  equal. If pnpm stops with `ERR_PNPM_NO_MATURE_MATCHING_VERSION`, wait, or for an urgent security fix list that
  package in `minimumReleaseAgeExclude` and remove it again once the version is 3 days old.
- **Pull requests and CI with the GitHub CLI (`gh`)**, recommended for agents: `gh pr create`, `gh pr view`,
  `gh run list`, `gh run watch`. If it isn't installed or logged in, ask the user rather than working around it.
- Tests: `pnpm test` (about 1 s) while working; it skips the slow research search (`pnpm test:research`, about 15 s).
- Before committing: `pnpm test:all`, `pnpm lint` and `pnpm build` must all pass, and `pnpm test:e2e` when the UI changed.
- CI (`.github/workflows/ci.yml`) runs the same checks, the e2e tests included, on every push (and on pull requests from forks). Check
  that it passes (`gh run list`, `gh run watch`) before asking for a merge.
- **The roadmap is in the GitHub issues,** with the labels and milestones described in CONTRIBUTING.md ("Ideas and the
  roadmap"). An issue holds the design of its work. Before starting, check its status label is `status: ready`; when
  work settles an open question or finds a new one, write it into the issue (or open one) and update its status. A pull
  request names its issue (`Closes #N` when it finishes it).
- **Documents in the repository describe the current state only** (index: `docs/README.md`): no plans, no ideas, no
  history of decisions, no dates of when something was decided, no milestone numbers. Plans and open questions go in
  the issues; history is in git. When a change lands, update the documents it makes wrong, in the same pull request.
  A short *why* for how things are is fine.
- **The site's pages (`site/`) are for people building layouts,** not developers: short, plain facts, sizes and how-to
  steps, with no reasoning about the design (that belongs in `docs/`) and none of the above history either.
- Background material is in `docs/background/`, research results in `docs/research/` (regenerate with `pnpm research`,
  `pnpm research:rokuhan` for Z Hex Track 220, and `pnpm research:eishindo` for T gauge).
- **Don't commit third-party documents** (PDFs, scans, catalog pages). Link to where they are published and list them,
  with the download location, in `docs/background/README.md`.
