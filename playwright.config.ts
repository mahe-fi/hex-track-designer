import { defineConfig, devices } from '@playwright/test';

// Browser smoke tests (pnpm test:e2e). They run in Firefox, which needs the fewest system libraries (see "Tools" in
// README.md). The app is served on 5174 so it doesn't clash with a dev server on 5173. With E2E_BUILT set
// (pnpm test:e2e:built) they run against the built site instead, as GitHub Pages serves it: under its subpath, with the
// documentation pages beside the app and the Content Security Policy, which the dev server leaves out. Tests open pages
// with relative URLs ('./'), so they work under either path.
const PORT = 5174;
const built = Boolean(process.env.E2E_BUILT);
const SITE_BASE = '/hex-trak-designer/';

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}${built ? SITE_BASE : '/'}`, trace: 'retain-on-failure' },
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
  webServer: {
    command: built
      ? `pnpm build:site && SITE_BASE=${SITE_BASE} pnpm preview --port ${PORT} --strictPort`
      : `pnpm dev --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}${built ? SITE_BASE : '/'}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
