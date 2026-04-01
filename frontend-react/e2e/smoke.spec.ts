import { test, expect } from '@playwright/test'

test.describe('Smoke', () => {
  test('home page loads and has app shell', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Darandare/i)
    const body = page.locator('body')
    await expect(body).toBeVisible()
    const main = page.getByRole('main').or(page.locator('#root'))
    await expect(main).toBeVisible({ timeout: 10000 })
  })

  test('auth page loads and shows login options', async ({ page }) => {
    await page.goto('/auth')
    await expect(page).toHaveTitle(/Darandare/i)
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 })
    await expect(page.getByRole('button', { name: /Google|Войти с Google|Continue with Google/i })).toBeVisible({ timeout: 5000 })
  })
})
