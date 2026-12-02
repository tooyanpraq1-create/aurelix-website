import { test as base, expect, type Browser, type BrowserContext, type Locator, type Page } from '@playwright/test'

/**
 * Shared helpers for the end-to-end tests. The suite is started by `npm run test:e2e`
 * (scripts/e2e/run.ts), which resets the test database, loads the demonstration content, creates
 * one administrator and one editor with random passwords and passes them in E2E_* variables.
 */

export type Account = { role: 'admin' | 'editor'; email: string; password: string }

function account(role: Account['role']): Account {
  const prefix = role === 'admin' ? 'E2E_ADMIN' : 'E2E_EDITOR'
  const email = process.env[`${prefix}_EMAIL`]
  const password = process.env[`${prefix}_PASSWORD`]
  if (!email || !password) throw new Error(`${prefix}_EMAIL and ${prefix}_PASSWORD are not set. Start the tests with "npm run test:e2e".`)
  return { role, email, password }
}

/** Contexts opened by the helpers below; closed after every test so tests do not share browsers or memory. */
const opened = new Set<BrowserContext>()

export const test = base.extend<{ closeContexts: void }>({
  closeContexts: [
    async ({ browser: _browser }, use) => {
      await use()
      await Promise.all([...opened].map((c) => c.close().catch(() => undefined)))
      opened.clear()
    },
    { auto: true },
  ],
})
export { expect }

export const admin = () => account('admin')
export const editor = () => account('editor')

let counter = 0
/** Short unique suffix so every run creates new, recognisable records. */
export function uid() {
  counter += 1
  return `${Date.now().toString(36).slice(-5)}${counter}${Math.random().toString(36).slice(2, 5)}`
}

export async function signIn(page: Page, who: Account) {
  await page.goto('/admin/login')
  await page.getByLabel('Email address').fill(who.email)
  await page.getByLabel('Password', { exact: true }).fill(who.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL((u) => u.pathname.startsWith('/admin') && u.pathname !== '/admin/login')
}

export type Session = { context: BrowserContext; page: Page }

/** A separate browser context (own cookies) signed in as the given account. */
export async function signedIn(browser: Browser, who: Account): Promise<Session> {
  const context = await browser.newContext()
  opened.add(context)
  const page = await context.newPage()
  leaveWithoutPrompt(page)
  await signIn(page, who)
  return { context, page }
}

/** Editors warn before leaving with unsaved changes; tests that navigate away on purpose confirm it. */
export function leaveWithoutPrompt(page: Page) {
  page.on('dialog', (d) => void (d.type() === 'beforeunload' ? d.accept() : d.dismiss()))
}

/** A separate browser context with no session: an anonymous website visitor. */
export async function visitor(browser: Browser): Promise<Session> {
  const context = await browser.newContext()
  opened.add(context)
  return { context, page: await context.newPage() }
}

/* ───────────── editor helpers ───────────── */

export type Intent = 'save' | 'publish' | 'unpublish' | 'draft' | 'archive'

export const publishingPanel = (page: Page) => page.getByRole('complementary', { name: 'Publishing' })

export async function clickIntent(page: Page, intent: Intent) {
  await publishingPanel(page).locator(`[data-intent="${intent}"]`).click()
}

/** Waits for the green confirmation that editors show after a successful save. */
export async function expectSuccess(page: Page, text: string | RegExp) {
  await expect(page.getByRole('status').filter({ hasText: text }).first()).toBeVisible()
}

/**
 * Waits for a red error summary. Always filter alerts by text: Next.js adds an empty, visually hidden
 * role="alert" route announcer to every page, which an unfiltered locator would match.
 */
export async function expectFailure(page: Page | Locator, text: string | RegExp) {
  await expect(page.getByRole('alert').filter({ hasText: text }).first()).toBeVisible()
}

/**
 * Fields are labelled "Name · EN"; required fields add a decorative "*" (aria-hidden) and a visually
 * hidden " (required)". Playwright's label text includes both, so the pattern allows them.
 */
export const field = (scope: Page | Locator, label: string) => scope.getByLabel(new RegExp(`^${escapeRegExp(label)}\\s?\\*?( \\(required\\))?$`))

export function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Picks the first images from the media library dialog opened by `opener`. */
export async function pickMedia(page: Page, opener: Locator, count = 1) {
  await opener.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const files = dialog.locator('ul[aria-label="Files"] button:not([disabled])')
  await expect(files.first()).toBeVisible()
  for (let i = 0; i < count; i++) await files.nth(i).click()
  await dialog.getByRole('button', { name: /^(Add selected|Use selected file)$/ }).click()
  await expect(dialog).toBeHidden()
}

export type NewProduct = { sku: string; name: string; nameTh?: string; summary: string; category: string }

/** Creates a product as a draft through the admin UI and returns its id and URL slug. */
export async function createProductDraft(page: Page, p: NewProduct): Promise<{ id: number; slug: string }> {
  await page.goto('/admin/products/new')
  await field(page, 'SKU / model code').fill(p.sku)
  await field(page, 'Product name · EN').fill(p.name)
  if (p.nameTh) await field(page, 'Product name · TH').fill(p.nameTh)
  await field(page, 'Category').selectOption({ label: p.category })
  await field(page, 'Short summary · EN').fill(p.summary)
  await pickMedia(page, page.getByRole('button', { name: 'Add images' }))
  const slug = await field(page, 'URL slug').inputValue()
  expect(slug).not.toBe('')
  await clickIntent(page, 'save')
  await page.waitForURL(/\/admin\/products\/\d+\?created=1$/)
  const id = Number(new URL(page.url()).pathname.split('/').pop())
  return { id, slug }
}

/** Loads a public URL as a visitor and returns the HTTP status. */
export async function statusOf(page: Page, path: string) {
  const res = await page.goto(path)
  return res?.status() ?? 0
}

export function formatBangkok(d: Date) {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Bangkok',
    timeZoneName: 'short',
  }).format(d)
}
