import { test, expect } from '@playwright/test'

test.describe('Realm picker and community', () => {
  test('realm picker page shows title and three realm cards', async ({ page }) => {
    await page.goto('/realm-picker')
    await expect(page).toHaveURL(/\/realm-picker/)
    await expect(page).toHaveTitle(/Darandare/i)
    // Title or subtitle (i18n: "Choose a community" / "Выберите сообщество")
    await expect(
      page.getByRole('heading', { level: 1 }).or(page.locator('h1'))
    ).toBeVisible({ timeout: 10000 })
    // Three realm options (IT, Science, Life — en/ru)
    const realmButtons = page.getByRole('button', { name: /IT|Science|Life|Наука|Жизнь/i })
    await expect(realmButtons).toHaveCount(3, { timeout: 5000 })
  })

  test('selecting a realm navigates to realm community and shows hub', async ({ page }) => {
    await page.goto('/realm-picker')
    await expect(page).toHaveURL(/\/realm-picker/)
    // Click IT (first card; label may be "IT" in en/ru)
    await page.getByRole('button', { name: /^IT$/i }).click()
    await expect(page).toHaveURL(/\/it\/community\/?$/, { timeout: 5000 })
    // Community hub content (main or section)
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 })
  })

  test('/community redirects to last or default realm', async ({ page }) => {
    await page.goto('/community')
    await expect(page).toHaveURL(/\/(it|science|life)\/community\/?/, { timeout: 5000 })
    await expect(page.getByRole('main')).toBeVisible({ timeout: 10000 })
  })
})
