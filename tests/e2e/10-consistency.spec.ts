import { spawn, type ChildProcess } from 'node:child_process'
import path from 'node:path'
import { type Page } from '@playwright/test'
import { admin, clickIntent, createProductDraft, expect, expectSuccess, field, signedIn, signIn, statusOf, test, uid, visitor } from './helpers'

/**
 * Starts a second, separate `next start` process on another port. Stopping and starting it again is
 * a real server restart: nothing survives in memory, so everything it shows comes from the database.
 */
const RESTART_PORT = Number(process.env.E2E_PORT ?? 3100) + 1
const restartOrigin = `http://localhost:${RESTART_PORT}`

async function startServer(): Promise<ChildProcess> {
  const bin = path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next')
  const env: Record<string, string | undefined> = { ...process.env }
  delete env.NODE_ENV // `next start` sets production itself
  const child = spawn(process.execPath, [bin, 'start', '-p', String(RESTART_PORT)], { cwd: process.cwd(), env: env as NodeJS.ProcessEnv, stdio: 'ignore' })
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`The second server exited with code ${child.exitCode}`)
    try {
      if ((await fetch(`${restartOrigin}/robots.txt`)).ok) return child
    } catch {
      /* not listening yet */
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  child.kill('SIGKILL')
  throw new Error('The second server did not start within 60 seconds')
}

async function stopServer(child: ChildProcess) {
  if (child.exitCode !== null) return
  const exited = new Promise((r) => child.once('exit', r))
  child.kill('SIGTERM')
  await Promise.race([exited, new Promise((r) => setTimeout(r, 10_000))])
  if (child.exitCode === null) child.kill('SIGKILL')
}

async function openSection(page: Page, label: string) {
  const section = page.locator('li.adm-card').filter({ hasText: label }).first()
  const toggle = section.locator('button[aria-expanded]').first()
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
  return section
}

test('TEST 10 · data stays consistent across reloads, sign-out/sign-in and a server restart', async ({ browser }) => {
  test.setTimeout(240_000)
  const id = uid()
  const heading = `Engineering partners since day one ${id}`
  const productName = `E2E Persistence Panel ${id}`
  const { page, context } = await signedIn(browser, admin())
  const { page: guest } = await visitor(browser)

  // Publish a change on a CMS page and a new product.
  await page.goto('/admin/pages/about')
  await field(await openSection(page, 'Page header'), 'Heading · EN').fill(heading)
  await clickIntent(page, 'publish')
  await expectSuccess(page, 'is published. The website now shows this version.')
  const { slug } = await createProductDraft(page, { sku: `E2E-PS-${id}`.toUpperCase(), name: productName, summary: 'Persistence check.', category: 'Industrial Control Panels' })
  await clickIntent(page, 'publish')
  await expectSuccess(page, 'is published and visible on the website.')

  // 1. Reloading — repeated requests always return the new version.
  for (let i = 0; i < 3; i++) {
    await guest.goto('/en/about')
    await expect(guest.locator('h1').first()).toHaveText(heading)
    expect(await statusOf(guest, `/en/products/${slug}`)).toBe(200)
  }
  await page.goto('/admin/pages/about')
  await expect(field(await openSection(page, 'Page header'), 'Heading · EN')).toHaveValue(heading)

  // 2. Signing out and in again — nothing was kept only in the browser session.
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/admin\/login\?signedOut=1$/)
  await page.goto('/admin/pages/about')
  await expect(page).toHaveURL(/\/admin\/login/)
  await signIn(page, admin())
  await page.goto('/admin/pages/about')
  await expect(field(await openSection(page, 'Page header'), 'Heading · EN')).toHaveValue(heading)
  await page.goto(`/admin/products?q=${encodeURIComponent(productName)}`)
  await expect(page.getByRole('row').filter({ hasText: productName })).toContainText('Published')

  // 3. A freshly started server shows the same content, including pages it has never rendered before …
  let server = await startServer()
  try {
    await guest.goto(`${restartOrigin}/en/about`)
    await expect(guest.locator('h1').first()).toHaveText(heading)
    expect(await statusOf(guest, `${restartOrigin}/en/products/${slug}`)).toBe(200)
    await expect(guest.locator('h1')).toHaveText(productName)

    // … a change made through it is stored …
    const later = `${heading} (edited after restart)`
    await page.goto(`${restartOrigin}/admin/pages/about`)
    await field(await openSection(page, 'Page header'), 'Heading · EN').fill(later)
    await clickIntent(page, 'publish')
    await expectSuccess(page, 'is published. The website now shows this version.')
    await guest.goto(`${restartOrigin}/en/about`)
    await expect(guest.locator('h1').first()).toHaveText(later)

    // … and survives stopping and starting the server again.
    await stopServer(server)
    server = await startServer()
    await guest.goto(`${restartOrigin}/en/about`)
    await expect(guest.locator('h1').first()).toHaveText(later)
    await guest.goto(`${restartOrigin}/th/about`)
    await expect(guest.locator('h1').first()).toBeVisible()
    expect(await statusOf(guest, `${restartOrigin}/en/products/${slug}`)).toBe(200)
    // The session lives in the database too, so the administrator is still signed in after the restart.
    await page.goto(`${restartOrigin}/admin/pages/about`)
    await expect(field(await openSection(page, 'Page header'), 'Heading · EN')).toHaveValue(later)
  } finally {
    await stopServer(server)
  }
  await context.close()
})
