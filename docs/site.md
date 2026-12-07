# The site and how it is deployed

The project's site is the documentation for people building layouts, with the designer app inside it. It is built from
this repository and served by GitHub Pages at `https://mahe-fi.github.io/hex-track-designer/`. For branches, a private
preview on Cloudflare Pages shows the same build, under `/hex-trak-designer/`.

## What is where

- `/`: the documentation pages (VitePress, sources in `site/`). The front page says what the designer does, with a
  screenshot, an example layout to download and links to the designer and the guide. The other pages: What Hex Track
  is (with the credit), Hex TRAK, Z Hex Track 220, Z Hex Track 275, T Hex Track 180, Building the tiles, Using the designer, Test fit (the kits to
  download), Want to help? and Reporting a problem.
- `/app/`: the designer.
- `third-party-notices.txt` at the root (Vue and VitePress) and in `/app/` (the app's bundle).

The pages describe things as they are, briefly; no design history and no plans.

**Generated from the app's code,** so the pages follow the catalogs: each hex system's figures and its tile catalog
(a picture and the pieces of every tile, grouped as in the palette) come from `src/site/catalog.ts`, and the Test fit
page's tables from `src/testfit/` and the files in `test-fit/`, through VitePress data loaders (`site/data/`). The site
build copies the kit files into the site, so its links never point at a stale copy.

**Example layout:** `site/public/examples/figure-eight.json`, a Hex TRAK figure eight with a bridge and a stub siding. A unit
test checks it opens cleanly, with valid ramps, no mismatched ends and every raised tile supported. Its ramps climb
through curves and are marked steep, and the siding ends open, so the screenshot shows the warnings as a user sees
them. The front page's screenshots of it (light and dark) are made by `node scripts/site-screenshots.mjs`.

**Links between the parts:** the app's About dialog links to the documentation and the notices; the documentation's
header and front page link to the app through the site base, and its footer to its own notices and the licences.

## Build and checks

- `pnpm build:site` builds the documentation pages into `dist`, then the app, with Vite's `base` set to
  `/hex-track-designer/app/`, into `dist/app` (VitePress empties `dist`, so it goes first). `pnpm preview:site` serves
  the whole of `dist` under the site path.
- `pnpm test:e2e:built` builds the whole site and runs every browser test against it, the app under
  `/hex-track-designer/app/`, with the Content Security Policy, so a wrong `base` or a broken asset path fails CI, not the
  live site. `e2e/site.e2e.ts` follows the links between the app and the documentation and opens the pages.

## GitHub Pages

`.github/workflows/pages.yml` runs when CI has passed on `main`, builds the commit CI checked, and deploys `dist` with
`actions/deploy-pages` (pinned actions, `pages: write` only in the deploy job). It can also be started by hand. It
is skipped if the repository is private, as Pages needs a public repository on this plan.

## Private preview

`.github/workflows/preview.yml` deploys the same build to Cloudflare Pages, where Cloudflare Access lets in only the email
addresses on its list, who log in with a one-time code; the pages also ask search engines not to index them. The site
sits under `/hex-trak-designer/`, not GitHub Pages' path, because that is the address the invited people have: the
workflow sets `SITE_BASE`, which `pnpm build:site` uses instead of its own. The root of each address redirects there.

- **`main`:** served by GitHub Pages, as the repository is public. Only if the repository were private would the
  workflow deploy `main` here after CI has passed on it, to
  `https://hex-trak-designer-preview.pages.dev/hex-trak-designer/`.
- **Any branch, by hand:** Actions → Preview → Run workflow and pick the branch, or
  `gh workflow run preview.yml --ref <branch>`. It goes to `https://<branch>.hex-trak-designer-preview.pages.dev/`
  (Cloudflare shortens long names and replaces characters other than letters, digits and `-`). Only people with write
  access to the repository can run it.

Before each deploy the workflow runs `scripts/previewSetup.mts`, which looks at what exists on Cloudflare and creates or
corrects the rest: the Pages project, the One-time PIN login, the policy "Hex Trak Designer preview: invited people" and
an Access application covering both `hex-trak-designer-preview.pages.dev` and the per-deploy addresses under it. An
application already covering them, such as one made by the dashboard's "Enable access policy" button, is taken over. It
then checks that the address asks an anonymous visitor to log in, and deploys only if it does; after the deploy it
checks the site and the new deployment's own address again.

**Setting it up (owner, once):**

1. A free Cloudflare account, with Zero Trust joined on the Free plan (a team name; up to 50 people). The API can't do
   this part.
2. An API token (My Profile → API Tokens → Create custom token) for this account only, with the permissions:
   - Account → Cloudflare Pages → Edit;
   - Account → Access: Apps and Policies → Edit;
   - Account → Access: Organizations, Identity Providers, and Groups → Edit.
3. In the repository's Settings → Secrets and variables → Actions, the secrets `CLOUDFLARE_API_TOKEN` (the token) and
   `PREVIEW_EMAILS` (the people let in: email addresses separated by commas or new lines). The workflow finds the account
   from the token; `CLOUDFLARE_ACCOUNT_ID` is needed only if the token reaches more than one.
4. Run the Preview workflow by hand, then open `https://hex-trak-designer-preview.pages.dev/` in a private window: it
   must ask for an email address.

To let someone in, add their address to `PREVIEW_EMAILS` and run the workflow. To take the preview down, delete the
Pages project, the Access application and policy, and the token, and remove the secrets.

## Issue forms

`.github/ISSUE_TEMPLATE/`: **Report a problem** (`bug_report.yml`, asks for the exported layout file) and **Test fit
report** (`test_fit.yml`, results measured on a test-fit kit, labelled `test-fit`); `config.yml` sends security problems
to private vulnerability reporting. The site's Reporting a problem and Test fit pages link to them.
