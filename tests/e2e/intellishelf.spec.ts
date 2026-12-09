import { expect, test } from '@playwright/test'

const ALL_34_ROUTES = [
  '/',
  '/explore',
  '/books/book-001',
  '/navigate',
  '/assistant',
  '/about',
  '/non-existent-route-404',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/onboarding',
  '/student/dashboard',
  '/student/dashboard/reading',
  '/student/dashboard/collections',
  '/student/library',
  '/student/scan',
  '/student/recommendations',
  '/student/favorites',
  '/student/reservations',
  '/student/history',
  '/student/notifications',
  '/student/settings',
  '/admin/dashboard',
  '/admin/books',
  '/admin/copies',
  '/admin/students',
  '/admin/locations',
  '/admin/layout',
  '/admin/qr',
  '/admin/transactions',
  '/admin/reservations',
  '/admin/analytics',
  '/admin/settings',
]

test.describe('IntelliShelf Complete Refined Frontend Verification', () => {
  test('visits all 34 routes with zero console errors or broken images', async ({ page }) => {
    test.setTimeout(60_000)
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(`${page.url()}: ${msg.text()}`)
      }
    })
    page.on('pageerror', (error) => {
      consoleErrors.push(`${page.url()}: ${error.message}`)
    })

    await page.setViewportSize({ width: 1440, height: 900 })

    for (const route of ALL_34_ROUTES) {
      await page.goto(route)
      await expect(page.locator('#main-content')).toBeVisible()

      const brokenImages = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('img'))
        return imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.src)
      })
      expect(brokenImages, `Broken images on ${route}`).toEqual([])
    }

    expect(consoleErrors).toEqual([])
  })

  test('verifies workflows, light/dark modes, responsive sizes, and captures refined screenshots', async ({
    page,
  }) => {
    test.setTimeout(90_000)
    // 1. Desktop (1440x900) Landing Page
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(
      page.getByRole('heading', { name: /Find Smarter\. Navigate Faster\./i }),
    ).toBeVisible()
    await page.waitForTimeout(700)
    await page.screenshot({ path: 'docs/screenshots/desktop-home.png', fullPage: false })

    // 2. Explore Books & Book Details
    await page.goto('/explore')
    await expect(page.getByRole('heading', { name: 'Explore Books' })).toBeVisible()
    await page.screenshot({ path: 'docs/screenshots/desktop-explore.png', fullPage: false })

    await page.getByLabel('Search books').fill('Operating System Concepts')
    await page.getByRole('link', { name: 'View Details' }).first().click()
    await expect(page).toHaveURL(/\/books\/book-/)
    await expect(page.getByRole('heading', { name: 'Operating System Concepts' })).toBeVisible()
    await page.screenshot({ path: 'docs/screenshots/desktop-book-details.png', fullPage: false })

    // 3. 3D Navigation Overview, Walkthrough, Shelf Locator, and Dark Mode
    await page.getByRole('button', { name: 'Navigate to Book' }).click()
    await expect(page).toHaveURL(/\/navigate/)
    await expect(page.getByText('Turn-by-Turn Directions')).toBeVisible()
    await page.waitForTimeout(700)
    await page.screenshot({ path: 'docs/screenshots/desktop-navigate-3d.png', fullPage: false })

    await page.getByRole('button', { name: 'Walkthrough' }).click()
    await expect(page.getByText(/Simulated walkthrough/)).toBeVisible()
    await page.waitForTimeout(400)
    await page.screenshot({
      path: 'docs/screenshots/desktop-navigate-walkthrough.png',
      fullPage: false,
    })

    await page.getByRole('button', { name: 'Shelf Locator' }).click()
    await page.waitForTimeout(500)
    await page.screenshot({
      path: 'docs/screenshots/desktop-navigate-shelf-locator.png',
      fullPage: false,
    })

    // Dark Mode Navigation Check
    await page.getByRole('banner').getByRole('button', { name: 'Dark theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.getByRole('button', { name: 'Overview' }).click()
    await page.waitForTimeout(400)
    await page.screenshot({ path: 'docs/screenshots/desktop-navigate-dark.png', fullPage: false })
    await page.getByRole('banner').getByRole('button', { name: 'Light theme' }).click()

    // 4. Library Assistant
    await page.goto('/assistant')
    await page.getByRole('button', { name: 'Where is Operating System Concepts?' }).click()
    await expect(page.getByText(/Rack B1/).first()).toBeVisible()
    await page.screenshot({ path: 'docs/screenshots/desktop-assistant.png', fullPage: false })

    // 5. QR Scanner
    await page.goto('/student/scan')
    await page.getByRole('button', { name: 'Simulate Location QR Scan' }).click()
    await expect(page.getByText(/Location Checkpoint Confirmed/)).toBeVisible()
    await page.getByRole('button', { name: 'Simulate Book QR Scan' }).click()
    await expect(page.getByText(/Book QR ·/)).toBeVisible()
    await page.screenshot({ path: 'docs/screenshots/desktop-qr-scanner.png', fullPage: false })

    // 6. Student Dashboard (Overview, Continue Reading, Discover Collections) Light + Dark + Child Nav
    await page.goto('/student/dashboard')
    await expect(
      page.getByRole('heading', { name: 'Top 10 Personalized Book Picks' }),
    ).toBeVisible()
    const studentSidebarLinks = page
      .getByRole('navigation', { name: 'Primary sidebar links' })
      .getByRole('link')
    await expect(studentSidebarLinks).toHaveCount(6)

    // Verify expandable Dashboard child links in expanded sidebar mode
    await page.getByRole('button', { name: 'Expand sidebar' }).click()
    const dashboardChildRegion = page.getByRole('region', { name: 'Dashboard sub-navigation' })
    await expect(dashboardChildRegion).toBeVisible()
    await expect(dashboardChildRegion.getByRole('link', { name: 'Overview' })).toBeVisible()
    await expect(dashboardChildRegion.getByRole('link', { name: 'Continue Reading' })).toBeVisible()
    await expect(
      dashboardChildRegion.getByRole('link', { name: 'Discover Collections' }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Collapse sidebar' }).click()

    // Notification Bell dropdown
    await page.getByRole('button', { name: /Notifications/i }).click()
    await expect(page.getByRole('dialog', { name: 'Notifications dropdown' })).toBeVisible()
    await page.keyboard.press('Escape')

    await page.screenshot({
      path: 'docs/screenshots/desktop-student-dashboard.png',
      fullPage: false,
    })

    await page.getByRole('button', { name: 'Dark theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.waitForTimeout(250)
    await page.screenshot({
      path: 'docs/screenshots/desktop-student-dashboard-dark.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Light theme' }).click()

    // 6b. Continue Reading subpage (/student/dashboard/reading) — carousel selection + progress update + Light/Dark
    await page
      .getByRole('navigation', { name: 'Dashboard sections' })
      .getByRole('link', { name: 'Continue Reading' })
      .click()
    await expect(page).toHaveURL(/\/student\/dashboard\/reading/)
    await expect(page.getByRole('heading', { name: /Your next chapter awaits/i })).toBeVisible()
    await page.getByRole('button', { name: 'Next book in reading queue' }).click()
    await page.getByRole('button', { name: '+10%' }).click()
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(250)
    await page.screenshot({
      path: 'docs/screenshots/desktop-continue-reading.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Dark theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.waitForTimeout(250)
    await page.screenshot({
      path: 'docs/screenshots/desktop-continue-reading-dark.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Light theme' }).click()

    // 6c. Discover Collections subpage (/student/dashboard/collections) — filtering, View Collection & Light/Dark
    await page
      .getByRole('navigation', { name: 'Dashboard sections' })
      .getByRole('link', { name: 'Discover Collections' })
      .click()
    await expect(page).toHaveURL(/\/student\/dashboard\/collections/)
    await expect(page.getByRole('heading', { name: 'Discover Curated Collections' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Handpicked for You' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'GATE Preparation Collection' })).toBeVisible()
    await page.screenshot({
      path: 'docs/screenshots/desktop-discover-collections.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Dark theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.waitForTimeout(250)
    await page.screenshot({
      path: 'docs/screenshots/desktop-discover-collections-dark.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Light theme' }).click()
    await page
      .getByRole('button', { name: /View Collection/i })
      .first()
      .click()
    await expect(page.getByRole('button', { name: 'All Collections' })).toBeVisible()
    await page.getByRole('button', { name: 'All Collections' }).click()

    // Consolidated My Library 5-tab workspace + legacy redirect check
    await page.goto('/student/favorites')
    await expect(page).toHaveURL(/\/student\/library\?tab=favorites/)
    await expect(page.getByRole('heading', { name: 'My Library' })).toBeVisible()
    await page.getByRole('tab', { name: /Reservations/i }).click()
    await expect(page).toHaveURL(/\/student\/library\?tab=reservations/)
    await page.getByRole('tab', { name: /Reading Lists/i }).click()
    await page.getByRole('tab', { name: /Borrowing History/i }).click()
    await page.getByRole('tab', { name: /Currently Borrowed/i }).click()
    await page.screenshot({ path: 'docs/screenshots/desktop-my-library.png', fullPage: false })

    // 7. Librarian Dashboard (8-item sidebar + sub-nav tabs) & Layout Editor
    await page.goto('/admin/dashboard')
    await expect(page.getByRole('heading', { name: 'Librarian Dashboard' })).toBeVisible()
    const adminSidebarLinks = page
      .getByRole('navigation', { name: 'Primary sidebar links' })
      .getByRole('link')
    await expect(adminSidebarLinks).toHaveCount(8)
    await page.screenshot({
      path: 'docs/screenshots/desktop-admin-dashboard.png',
      fullPage: false,
    })

    await page.goto('/admin/books')
    await expect(page.getByRole('navigation', { name: 'Section sub-navigation' })).toBeVisible()

    await page.goto('/admin/layout')
    await expect(page.getByRole('heading', { name: '3D Library Layout Editor' })).toBeVisible()
    await page.waitForTimeout(600)
    await page.screenshot({ path: 'docs/screenshots/desktop-layout-editor.png', fullPage: false })

    // 8. Laptop (1280x800), Tablet (768x1024), Mobile (390x844 & 360x800) Overflow Checks
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/student/dashboard')
    await expect(
      page.getByRole('heading', { name: 'Top 10 Personalized Book Picks' }),
    ).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    ).toBe(false)

    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/navigate')
    await expect(page.getByRole('heading', { name: '3D Library Navigation' })).toBeVisible()
    await page.waitForTimeout(500)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    ).toBe(false)
    await page.screenshot({ path: 'docs/screenshots/tablet-navigate.png', fullPage: false })

    for (const [width, height] of [
      [390, 844],
      [360, 800],
    ]) {
      await page.setViewportSize({ width, height })
      for (const route of [
        '/student/dashboard',
        '/student/dashboard/reading',
        '/student/dashboard/collections',
      ]) {
        await page.goto(route)
        await expect(page.locator('#main-content')).toBeVisible()
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
          `Horizontal overflow on ${route} at ${width}x${height}`,
        ).toBe(false)
      }
    }

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/student/dashboard')
    await expect(
      page.getByRole('heading', { name: 'Top 10 Personalized Book Picks' }),
    ).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Mobile bottom navigation' })).toBeVisible()
    await page.screenshot({
      path: 'docs/screenshots/mobile-student-dashboard.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Dark theme' }).click()
    await page.waitForTimeout(200)
    await page.screenshot({
      path: 'docs/screenshots/mobile-student-dashboard-dark.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Light theme' }).click()

    await page.goto('/student/dashboard/reading')
    await expect(page.getByRole('heading', { name: /Your next chapter awaits/i })).toBeVisible()
    await page.screenshot({
      path: 'docs/screenshots/mobile-continue-reading.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Dark theme' }).click()
    await page.waitForTimeout(200)
    await page.screenshot({
      path: 'docs/screenshots/mobile-continue-reading-dark.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Light theme' }).click()

    await page.goto('/student/dashboard/collections')
    await expect(page.getByRole('heading', { name: 'Discover Curated Collections' })).toBeVisible()
    await page.screenshot({
      path: 'docs/screenshots/mobile-discover-collections.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Dark theme' }).click()
    await page.waitForTimeout(200)
    await page.screenshot({
      path: 'docs/screenshots/mobile-discover-collections-dark.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Light theme' }).click()

    await page.goto('/navigate')
    await expect(page.getByRole('heading', { name: '3D Library Navigation' })).toBeVisible()
    await page.waitForTimeout(500)
    await page.screenshot({ path: 'docs/screenshots/mobile-navigate.png', fullPage: false })
  })
})
