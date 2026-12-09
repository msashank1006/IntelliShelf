import { expect, test } from '@playwright/test'

test.describe('IntelliShelf Phase 1 Foundation', () => {
  test('renders foundation overview, toggles theme, validates routes, and fits mobile viewport', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })
    page.on('pageerror', (error) => {
      consoleErrors.push(error.message)
    })

    await page.goto('/')
    await expect(
      page.getByRole('heading', { name: 'Find Smarter. Navigate Faster. Learn Better.' }),
    ).toBeVisible()

    // Verify IntelliShelf brand palette swatches are present
    for (const hex of ['#0F172A', '#2563EB', '#0D9488', '#06B6D4', '#F8FAFC']) {
      await expect(page.getByText(hex)).toBeVisible()
    }

    // Verify theme toggling via header control
    const navbar = page.getByRole('banner')
    await navbar.getByRole('button', { name: 'Dark theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await navbar.getByRole('button', { name: 'Light theme' }).click()
    await expect(page.locator('html')).not.toHaveClass(/dark/)

    // Verify placeholder routes
    await page.getByRole('link', { name: 'Explore Modules' }).click()
    await expect(page).toHaveURL(/\/discovery$/)
    await expect(page.getByRole('heading', { name: 'Smart Book Discovery' })).toBeVisible()

    await page.goto('/navigation-3d')
    await expect(
      page.getByRole('heading', { name: 'Interactive 3D Indoor Navigation' }),
    ).toBeVisible()

    await page.goto('/unknown-shelf')
    await expect(page.getByRole('heading', { name: 'Aisle not found' })).toBeVisible()

    // Mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(hasHorizontalOverflow).toBe(false)

    await page.getByRole('button', { name: 'Open navigation menu' }).click()
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible()

    expect(consoleErrors).toEqual([])
  })
})
