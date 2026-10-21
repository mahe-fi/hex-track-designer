import { defineConfig, devices } from '@playwright/test';

// Browser smoke tests (pnpm test:e2e). They run in Firefox, which works on WSL without extra system packages
// (except libasound; see AGENTS.md). The app is served on 5174 so it doesn't clash with a dev server on 5173.
const PORT = 5174;

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }],
  webServer: {
    command: `pnpm dev --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
});
