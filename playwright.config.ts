import { existsSync, readFileSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';
import { parseLocalEnv } from './e2e/localEnv';

// Settings for this machine only: where the browsers' system libraries are, written by `pnpm setup:browser-libs`
// (README.md, "The browsers' system libraries"). It may set nothing else; see e2e/localEnv.ts. The browsers are started
// after this, so they get these variables too.
if (existsSync('.env')) Object.assign(process.env, parseLocalEnv(readFileSync('.env', 'utf8')));

// Browser smoke tests (pnpm test:e2e), in Firefox, Chromium (Chrome, Edge) and WebKit (Safari); for the system libraries
// they need, see "Tools" in README.md. The app is served on 5174 so it doesn't clash with a dev server on 5173. With E2E_BUILT set
// (pnpm test:e2e:built) they run against the built site instead, as GitHub Pages serves it: the documentation pages at
// the site's path, the app under app/, with the Content Security Policy, which the dev server leaves out. Tests open the
// app with relative URLs ('./'), so they work under either path.
const PORT = 5174;
const built = Boolean(process.env.E2E_BUILT);
const SITE_BASE = '/hex-track-designer/';

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}${built ? `${SITE_BASE}app/` : '/'}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: built
      ? `pnpm build:site && pnpm preview:site --port ${PORT} --strictPort`
      : `pnpm dev --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}${built ? SITE_BASE : '/'}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
