import fs from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { type Page } from '@playwright/test'
import { admin, expect, signedIn, test, visitor } from './helpers'

/**
 * Automated WCAG 2.2 A/AA checks with axe-core on every page in the sitemap, the main admin screens and a
 * few interactive states. Automated checks find roughly a third to a half of accessibility problems; the
 * manual keyboard checks below and the review notes in docs/06-testing-report.md cover the rest.
 */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa']

type Finding = { page: string; id: string; impact: string | null | undefined; help: string; nodes: string[] }

async function audit(page: Page, label: string, findings: Finding[]) {
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  for (const v of result.violations) findings.push({ page: label, id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 5).map((n) => n.target.join(' ')) })
  return result.passes.length
}

async function sitemapPaths(page: Page) {
  const xml = await (await page.request.get('/sitemap.xml')).text()
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname)
}

test('WCAG 2.2 AA (axe): every public page, the admin screens and interactive states', async ({ browser }) => {
  test.setTimeout(900_000)
  const findings: Finding[] = []
  let pagesChecked = 0
  const { page: guest } = await visitor(browser)

  const paths = await sitemapPaths(guest)
  expect(paths.length).toBeGreaterThan(30)
  for (const path of [...paths, '/en/search?q=panel', '/th/search?q=ตู้', '/en/this-page-does-not-exist']) {
    await guest.goto(path)
    await audit(guest, path, findings)
    pagesChecked++
  }

  // States: contact form with validation errors, the mobile menu open.
  await guest.goto('/en/contact')
  await guest.getByRole('button', { name: 'Send inquiry' }).click()
  await expect(guest.locator('form [role="alert"]').first()).toBeVisible()
  await audit(guest, '/en/contact (validation errors shown)', findings)
  await guest.setViewportSize({ width: 390, height: 844 })
  await guest.goto('/en')
  await guest.getByRole('button', { name: 'Menu' }).click()
  await audit(guest, '/en (mobile menu open)', findings)
  pagesChecked += 2

  const { page } = await signedIn(browser, admin())
  const adminPaths = ['/admin', '/admin/pages', '/admin/pages/home', '/admin/products', '/admin/products/1', '/admin/products/new', '/admin/categories', '/admin/categories/1', '/admin/projects', '/admin/news', '/admin/news/1', '/admin/news/categories', '/admin/media', '/admin/media/1', '/admin/navigation', '/admin/seo', '/admin/inquiries', '/admin/settings', '/admin/users', '/admin/activity', '/admin/account']
  for (const path of adminPaths) {
    await page.goto(path)
    await audit(page, path, findings)
    pagesChecked++
  }
  await page.goto('/admin/products/new')
  await page.getByRole('button', { name: 'Add images' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await audit(page, '/admin/products/new (media picker open)', findings)
  const { page: loginPage } = await visitor(browser)
  await loginPage.goto('/admin/login')
  await audit(loginPage, '/admin/login', findings)
  pagesChecked += 2

  await fs.mkdir('test-results', { recursive: true })
  await fs.writeFile('test-results/a11y-report.json', JSON.stringify({ pagesChecked, tags: TAGS, findings }, null, 2))
  const summary = findings.map((f) => `${f.page} — ${f.id} (${f.impact}): ${f.help} → ${f.nodes.join(' | ')}`).join('\n')
  expect(findings, `axe found ${findings.length} problem(s) on ${pagesChecked} pages:\n${summary}`).toEqual([])
})

test('keyboard: skip link, visible focus and the mobile menu', async ({ browser }) => {
  const { page } = await visitor(browser)
  await page.goto('/en')
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: /skip to (main )?content/i })
  await expect(skip).toBeFocused()
  await expect(skip).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()

  // Focus indicators: the focused element has a visible outline or box-shadow.
  await page.keyboard.press('Tab')
  const focusStyle = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement
    const s = getComputedStyle(el)
    return { outline: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0, shadow: s.boxShadow !== 'none' }
  })
  expect(focusStyle.outline || focusStyle.shadow).toBe(true)

  // Mobile menu: opens with the keyboard, reports its state and closes with Escape.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/en')
  const menu = page.getByRole('button', { name: 'Menu' })
  await menu.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: /close/i }).first()).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Products' }).first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false')
})
