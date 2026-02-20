import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright E2E config for Aetheris frontend.
 * Run with: npx playwright test
 * Ensure the app is served first (e.g. npm run dev on :5173 or npm run preview).
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5173/',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  /* Run `npm run dev` or `npm run preview` before E2E tests, or set PLAYWRIGHT_BASE_URL. */
})
