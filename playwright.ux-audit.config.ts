import { defineConfig, devices } from '@playwright/test'
import { apiTarget } from './e2e/support/env'

// UI/UX audit capture (#60): screenshots every page per role × viewport × locale against staging.
// Run: npx playwright test -c playwright.ux-audit.config.ts
const target = apiTarget()
const PORT = 5179

export default defineConfig({
  testDir: './e2e',
  testMatch: [/auth\.setup\.ts/, /ux-audit\/.*\.ts/],
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  workers: 4,
  retries: 0,
  timeout: 40 * 60_000,
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chromium', // full build; headless-shell download is not needed
    baseURL: `http://localhost:${PORT}`,
    locale: 'en-US',
    timezoneId: 'Africa/Cairo',
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    { name: 'capture', testMatch: /ux-audit\/capture\.ts/, dependencies: ['setup'] },
    { name: 'gaps', testMatch: /ux-audit\/gaps\.ts/, dependencies: ['setup'] },
  ],
  webServer: {
    command: `npx vite --config vite.e2e.config.ts --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    env: { E2E_API_TARGET: target },
  },
})
