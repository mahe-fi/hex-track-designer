import { defineConfig, devices } from '@playwright/test';

// Browser smoke tests (pnpm test:e2e). They run in Firefox, which needs the fewest system libraries (see "Tools" in
// README.md). The app is served on 5174 so it doesn't clash with a dev server on 5173. With E2E_BUILT set
// (pnpm test:e2e:built) they run against the production build instead, as the site serves it: with its Content Security
// Policy, which the dev server leaves out.
const PORT = 5174;
const built = Boolean(process.env.E2E_BUILT);

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
  webServer: {
    command: built ? `pnpm build && pnpm preview --port ${PORT} --strictPort` : `pnpm dev --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
