import { type APIRequestContext, type Page } from '@playwright/test'
import { admin, editor, expect, expectSuccess, field, signedIn, test, uid, visitor } from './helpers'

/**
 * Server Actions are plain POST requests identified by a "Next-Action" header. These tests capture a real
 * request made by an administrator and send it again as other users, so they check what the server
 * enforces, independently of which buttons the interface shows.
 */
type Captured = { url: string; headers: Record<string, string>; body: string }

async function captureAction(page: Page, trigger: () => Promise<unknown>): Promise<Captured> {
  const pending = page.waitForRequest((r) => r.method() === 'POST' && !!r.headers()['next-action'])
  await trigger()
  const r = await pending
  const h = r.headers()
  return {
    url: r.url(),
    headers: { 'next-action': h['next-action']!, 'content-type': h['content-type'] ?? 'text/plain;charset=UTF-8', accept: 'text/x-component' },
    body: r.postData() ?? '',
  }
}

async function replay(request: APIRequestContext, c: Captured, body: string, origin = new URL(c.url).origin, extra: Record<string, string> = {}) {
  const res = await request.post(c.url, { headers: { ...c.headers, origin, ...extra }, data: body, maxRedirects: 0 })
  return { status: res.status(), text: await res.text(), location: res.headers()['location'] ?? '' }
}

/** Server Action arguments are sent as a JSON array; this rewrites the first argument. */
function withFirstArg(body: string, patch: Record<string, unknown>) {
  const args = JSON.parse(body) as Record<string, unknown>[]
  args[0] = { ...args[0], ...patch }
  return JSON.stringify(args)
}

test.describe('TEST 09 · security', () => {
  test('visitors without a valid session cannot open the admin, previews or admin actions', async ({ browser }) => {
    const { page: guest, context } = await visitor(browser)

    for (const path of ['/admin', '/admin/products', '/admin/users', '/admin/settings', '/admin/media/1']) {
      const res = await guest.request.get(path, { maxRedirects: 0 })
      expect(res.status(), path).toBe(307)
      expect(res.headers()['location'], path).toMatch(/\/admin\/login(\?next=|$)/)
    }
    await guest.goto('/en/preview/product/1')
    await expect(guest).toHaveURL(/\/admin\/login\?next=%2Fen%2Fpreview%2Fproduct%2F1$/)
    await guest.goto('/en/preview/page/home')
    await expect(guest).toHaveURL(/\/admin\/login\?next=/)

    // A made-up session cookie passes the quick cookie check in front of the admin but not the server.
    await context.addCookies([{ name: 'aurelix_session', value: `forged-${uid()}${uid()}`, url: new URL(guest.url()).origin }])
    for (const path of ['/admin', '/admin/products', '/admin/settings']) {
      await guest.goto(path)
      await expect(guest, path).toHaveURL(/\/admin\/login/)
    }
    await guest.goto('/en/preview/page/home')
    await expect(guest).toHaveURL(/\/admin\/login/)
  })

  test('editors manage content but cannot reach or call administrator functions', async ({ browser }) => {
    const id = uid()
    const { page: adminPage } = await signedIn(browser, admin())
    const { page: editorPage, context: editorContext } = await signedIn(browser, editor())
    const { context: anonymous } = await visitor(browser)

    // The editor's menu has no administration section …
    const nav = editorPage.getByRole('navigation', { name: 'Admin' })
    await expect(nav.getByRole('link', { name: 'Products' })).toBeVisible()
    for (const name of ['Users', 'Site settings', 'Activity log']) await expect(nav.getByRole('link', { name })).toHaveCount(0)
    // … and typing the addresses does not help, because each page checks the role on the server.
    for (const path of ['/admin/users', '/admin/users/new', '/admin/settings', '/admin/activity']) {
      await editorPage.goto(path)
      await expect(editorPage, path).toHaveURL(/\/admin\/forbidden$/)
      await expect(editorPage.locator('h1')).toHaveText('You don’t have access to this page')
    }
    await editorPage.goto('/admin/products')
    await expect(editorPage.locator('h1')).toHaveText('Products')

    // Capture the administrator's "Save settings" request …
    await adminPage.goto('/admin/settings')
    const originalPhone = await field(adminPage, 'Phone').inputValue()
    const settings = await captureAction(adminPage, () => adminPage.getByRole('button', { name: 'Save settings' }).click())
    await expectSuccess(adminPage, 'Site settings saved.')
    const tampered = withFirstArg(settings.body, { phone: `+66 0 0000 ${id}` })

    // … and replay it as the editor and as an anonymous client: refused on the server.
    const asEditor = await replay(editorContext.request, settings, tampered)
    expect(asEditor.text).toContain('"code":"FORBIDDEN"')
    expect(asEditor.text).not.toContain('"ok":true')
    // Without any cookie the request is already turned away in front of the admin (redirect to sign-in) …
    const asAnonymous = await replay(anonymous.request, settings, tampered)
    expect(asAnonymous.status).toBe(307)
    expect(asAnonymous.location).toContain('/admin/login')
    // … and with a made-up cookie it reaches the action, which checks the session itself.
    const forged = await replay(anonymous.request, settings, tampered, undefined, { cookie: `aurelix_session=forged-${uid()}${uid()}` })
    expect(forged.text).toContain('"code":"UNAUTHENTICATED"')

    // Capture the administrator creating a user, then try to create an administrator account as the editor.
    await adminPage.goto('/admin/users/new')
    await field(adminPage, 'Full name').fill(`E2E Temporary Editor ${id}`)
    await field(adminPage, 'Email address').fill(`temp-editor-${id}@aurelix.example`)
    await field(adminPage, 'Role').selectOption('editor')
    await field(adminPage, 'Initial password').fill(`Temp-${id}-${uid()}-pass`)
    const createUser = await captureAction(adminPage, () => adminPage.getByRole('button', { name: 'Create account' }).click())
    await adminPage.waitForURL(/\/admin\/users\/\d+\?created=1$/)
    const escalation = withFirstArg(createUser.body, { email: `escalate-${id}@aurelix.example`, role: 'admin', name: 'Escalation attempt' })
    const created = await replay(editorContext.request, createUser, escalation)
    expect(created.text).toContain('"code":"FORBIDDEN"')

    // Nothing changed.
    await adminPage.goto('/admin/settings')
    await expect(field(adminPage, 'Phone')).toHaveValue(originalPhone)
    await adminPage.goto(`/admin/users`)
    await expect(adminPage.getByText(`temp-editor-${id}@aurelix.example`)).toBeVisible()
    await expect(adminPage.getByText(`escalate-${id}@aurelix.example`)).toHaveCount(0)
    const { page: guest } = await visitor(browser)
    await guest.goto('/en/contact')
    await expect(guest.getByText(`+66 0 0000 ${id}`)).toHaveCount(0)

    // Requests sent from another site (a different Origin) are refused, even with an administrator's cookie.
    const crossSite = await replay(adminPage.context().request, settings, tampered, 'https://evil.example')
    expect(crossSite.text).not.toContain('"ok":true')
    await adminPage.goto('/admin/settings')
    await expect(field(adminPage, 'Phone')).toHaveValue(originalPhone)
  })

  test('sign-in: generic errors, throttling, protected cookie, sign-out ends the session on the server', async ({ browser }) => {
    const { page } = await visitor(browser)
    const unknown = `nobody-${uid()}@aurelix.example`
    const attempt = async (email: string, password: string) => {
      await page.goto('/admin/login')
      await page.getByLabel('Email address').fill(email)
      await page.getByLabel('Password', { exact: true }).fill(password)
      await page.getByRole('button', { name: 'Sign in' }).click()
      return page.locator('form [role="alert"]')
    }

    // The same message whether the account exists or not.
    await expect(await attempt(admin().email, 'wrong-password-123')).toHaveText('The email or password is incorrect.')
    for (let i = 0; i < 5; i++) await expect(await attempt(unknown, `wrong-${i}-password`)).toHaveText('The email or password is incorrect.')
    await expect(await attempt(unknown, 'wrong-again-password')).toHaveText('Too many failed sign-in attempts. Please wait 15 minutes and try again.')

    // A successful sign-in ignores a "next" address on another site and sets an HttpOnly, SameSite
    // session cookie with a random value.
    const { context, page: adminPage } = await visitor(browser)
    await adminPage.goto('/admin/login?next=//evil.example/steal')
    await adminPage.getByLabel('Email address').fill(admin().email)
    await adminPage.getByLabel('Password', { exact: true }).fill(admin().password)
    await adminPage.getByRole('button', { name: 'Sign in' }).click()
    await adminPage.waitForURL((u) => u.pathname === '/admin')
    expect(new URL(adminPage.url()).host).toBe(new URL(page.url()).host)
    const cookie = (await context.cookies()).find((c) => c.name === 'aurelix_session')
    expect(cookie).toBeTruthy()
    expect(cookie!.httpOnly).toBe(true)
    expect(cookie!.sameSite).toBe('Lax')
    expect(cookie!.value.length).toBeGreaterThanOrEqual(32)
    expect(await adminPage.evaluate(() => document.cookie)).not.toContain('aurelix_session')

    // After signing out, the old cookie value no longer works anywhere.
    await adminPage.getByRole('button', { name: 'Sign out' }).click()
    await expect(adminPage).toHaveURL(/\/admin\/login\?signedOut=1$/)
    const { context: replayed, page: thief } = await visitor(browser)
    await replayed.addCookies([{ name: cookie!.name, value: cookie!.value, url: new URL(adminPage.url()).origin }])
    await thief.goto('/admin')
    await expect(thief).toHaveURL(/\/admin\/login/)
  })

  test('security headers are sent on public and admin pages', async ({ browser }) => {
    const { page } = await visitor(browser)
    for (const path of ['/en', '/th/products', '/admin/login']) {
      const res = await page.request.get(path)
      const h = res.headers()
      expect(h['content-security-policy'], path).toContain("frame-ancestors 'none'")
      expect(h['content-security-policy'], path).toContain("object-src 'none'")
      expect(h['x-frame-options'], path).toBe('DENY')
      expect(h['x-content-type-options'], path).toBe('nosniff')
      expect(h['referrer-policy'], path).toBe('strict-origin-when-cross-origin')
      expect(h['x-powered-by'], path).toBeUndefined()
    }
    const login = (await page.request.get('/admin/login')).headers()
    expect(login['x-robots-tag']).toContain('noindex')
    expect(login['cache-control']).toContain('no-store')
    const robots = await (await page.request.get('/robots.txt')).text()
    expect(robots).toMatch(/Disallow: \/admin/)
  })
})
