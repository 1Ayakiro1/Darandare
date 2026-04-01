import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright E2E config for Darandare frontend.
 *
 * Run all browsers:      npx playwright test
 * Run specific browser:  npx playwright test --project=webkit
 * Install browsers:      npx playwright install --with-deps
 *
 * Browsers required (run once):
 *   npx playwright install chromium webkit firefox
 *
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
  projects: [
    // ── Desktop ──────────────────────────────────────────────────────────────
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    // ── Mobile ───────────────────────────────────────────────────────────────
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 14'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 7'] },
    },
  ],
  /* Start dev server when not using PLAYWRIGHT_BASE_URL. */
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : { command: 'npm run dev', url: 'http://localhost:5173/', reuseExistingServer: true },
})
