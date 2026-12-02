import fs from 'node:fs/promises'
import { type Page } from '@playwright/test'
import { admin, expect, signedIn, test, visitor } from './helpers'

/**
 * Renders the main pages at four screen sizes, checks that nothing overflows horizontally and that text
 * stays readable, and saves full-page screenshots to test-results/screens/ for the visual review.
 */
const SIZES = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1366', width: 1366, height: 768 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
]

const PUBLIC = [
  ['home-en', '/en'],
  ['home-th', '/th'],
  ['products', '/en/products'],
  ['category', '/en/products/category/industrial-control-panels'],
  ['product', '/en/products/ax-cp-plc-control-panel'],
  ['product-th', '/th/products/ax-cp-plc-control-panel'],
  ['manufacturing', '/en/manufacturing'],
  ['industries', '/en/industries'],
  ['projects', '/en/projects'],
  ['quality', '/en/quality'],
  ['about', '/en/about'],
  ['news', '/en/news'],
  ['contact', '/en/contact'],
  ['search', '/en/search?q=panel'],
  ['not-found', '/en/this-page-does-not-exist'],
] as const

const ADMIN = [
  ['admin-dashboard', '/admin'],
  ['admin-products', '/admin/products'],
  ['admin-product-edit', '/admin/products/4'],
  ['admin-homepage', '/admin/pages/home'],
  ['admin-media', '/admin/media'],
  ['admin-navigation', '/admin/navigation'],
  ['admin-inquiries', '/admin/inquiries'],
  ['admin-seo', '/admin/seo'],
  ['admin-article-edit', '/admin/news/1'],
  ['admin-project-edit', '/admin/projects/1'],
  ['admin-users', '/admin/users'],
  ['admin-settings', '/admin/settings'],
  ['admin-activity', '/admin/activity'],
] as const

async function checkLayout(page: Page, label: string) {
  const m = await page.evaluate(() => {
    const doc = document.documentElement
    const tooSmall = [...document.querySelectorAll<HTMLElement>('p, li, a, button, label, input, td, th, dd, dt')]
      .filter((el) => el.offsetParent !== null && el.innerText?.trim())
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 10.5)
      .map((el) => `${el.tagName.toLowerCase()}: ${el.innerText.trim().slice(0, 40)}`)
    return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, tooSmall: tooSmall.slice(0, 5) }
  })
  expect(m.scrollWidth, `${label}: page scrolls sideways (${m.scrollWidth}px content in ${m.clientWidth}px)`).toBeLessThanOrEqual(m.clientWidth + 1)
  expect(m.tooSmall, `${label}: text smaller than 10.5px`).toEqual([])
}

/** Scrolls through the page so lazy-loaded images are in the screenshot, then jumps back to the top. */
async function loadLazyImages(page: Page) {
  await page.evaluate(async () => {
    const step = Math.max(200, Math.round(window.innerHeight * 0.75))
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 100))
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
    const pending = [...document.images].filter((img) => !img.complete)
    await Promise.all(
      pending.map(
        (img) =>
          new Promise((resolve) => {
            img.addEventListener('load', resolve, { once: true })
            img.addEventListener('error', resolve, { once: true })
            setTimeout(resolve, 8000)
          }),
      ),
    )
  })
}

test('public pages at four screen sizes: no sideways scrolling, readable text, screenshots for review', async ({ browser }) => {
  test.setTimeout(600_000)
  for (const size of SIZES) {
    const { page, context } = await visitor(browser)
    // Reduced motion turns off smooth scrolling, so the page is really back at the top for the screenshot.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: size.width, height: size.height })
    await fs.mkdir(`test-results/screens/${size.name}`, { recursive: true })
    for (const [name, path] of PUBLIC) {
      await page.goto(path)
      await page.evaluate(() => document.fonts.ready)
      await checkLayout(page, `${size.name} ${path}`)
      await loadLazyImages(page)
      await page.screenshot({ path: `test-results/screens/${size.name}/${name}.png`, fullPage: true })
    }
    await context.close()
  }
})

test('admin screens at four screen sizes', async ({ browser }) => {
  test.setTimeout(600_000)
  const { page } = await signedIn(browser, admin())
  for (const size of SIZES) {
    await page.setViewportSize({ width: size.width, height: size.height })
    for (const [name, path] of ADMIN) {
      await page.goto(path)
      await checkLayout(page, `${size.name} ${path}`)
      await page.screenshot({ path: `test-results/screens/${size.name}/${name}.png`, fullPage: true })
    }
  }
})
