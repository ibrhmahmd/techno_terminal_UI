import dns from 'node:dns'
import net from 'node:net'
import { defineConfig, devices } from '@playwright/test'
import { apiTarget } from './e2e/support/env'

// Networks without working IPv6 make Node's 250ms dual-stack race time out (vite proxy 502s, failed purge fetch).
// Prefer IPv4 and connect without the race, here and in the dev server.
const IPV4_FIRST = '--dns-result-order=ipv4first --no-network-family-autoselection'
dns.setDefaultResultOrder('ipv4first')
net.setDefaultAutoSelectFamily(false)

// Throws before anything starts unless E2E_API_TARGET is the staging API.
const target = apiTarget()
const PORT = 5179

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',
  fullyParallel: true,
  workers: 3,
  retries: 1,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'en-US',
    timezoneId: 'Africa/Cairo',
    actionTimeout: 15_000,
    navigationTimeout: 60_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    { name: 'sweep', testMatch: /sweep\.setup\.ts/, dependencies: ['setup'], use: { ...devices['Desktop Chrome'] } },
    {
      name: 'desktop',
      testMatch: /specs\/.*\.spec\.ts/,
      testIgnore: /mobile\.spec\.ts/,
      dependencies: ['sweep'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      testMatch: /specs\/.*mobile\.spec\.ts/,
      dependencies: ['sweep'],
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: {
    command: `npx vite --config vite.e2e.config.ts --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    // Never reuse a running `npm run dev`: that one proxies to production.
    reuseExistingServer: false,
    env: { E2E_API_TARGET: target, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} ${IPV4_FIRST}`.trim() },
  },
})
