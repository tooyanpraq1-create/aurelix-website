import { randomBytes } from 'node:crypto'
import sharp from 'sharp'
import { admin, expect, expectFailure, expectSuccess, field, signedIn, test, uid, visitor } from './helpers'

/**
 * Administration workflows beyond TEST 01–10, added during the functional review:
 * user accounts from creation to deactivation, and cleaning up the media library.
 */

test('accounts: an administrator adds an editor who can sign in; deactivating the account signs the editor out at once', async ({ browser }) => {
  const id = uid()
  const email = `e2e.editor.${id}@example.com`
  const password = `E2e-${randomBytes(15).toString('base64url')}` // random for every run, never stored
  const { page } = await signedIn(browser, admin())

  // There is no self-registration: an administrator creates the account.
  await page.goto('/admin/users/new')
  await field(page, 'Full name').fill(`E2E Editor ${id}`)
  await field(page, 'Email address').fill(email)
  await field(page, 'Role').selectOption('editor')
  await field(page, 'Initial password').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.waitForURL(/\/admin\/users\/\d+\?created=1$/)
  const userPath = new URL(page.url()).pathname

  // The new editor signs in and manages content, but administrator screens stay closed.
  const { page: ed } = await signedIn(browser, { role: 'editor', email, password })
  await ed.goto('/admin/products')
  await expect(ed.locator('h1')).toHaveText('Products')
  await ed.goto('/admin/users')
  await expect(ed.locator('h1')).toHaveText('You don’t have access to this page')

  // Deactivating the account ends the editor's session on the server, not only in the menu.
  await page.goto(userPath)
  await page.getByLabel('Account is active').uncheck()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expectSuccess(page, 'The account is deactivated and signed out.')
  await ed.goto('/admin/products')
  await expect(ed).toHaveURL(/\/admin\/login/)

  // A deactivated account cannot sign in again, and the message does not reveal why.
  await ed.getByLabel('Email address').fill(email)
  await ed.getByLabel('Password', { exact: true }).fill(password)
  await ed.getByRole('button', { name: 'Sign in' }).click()
  await expectFailure(ed, 'The email or password is incorrect.')
  await expect(ed).toHaveURL(/\/admin\/login/)
})

test('media: a file in use cannot be deleted; an unused file is deleted together with its public address', async ({ browser }) => {
  const id = uid()
  const title = `e2e delete ${id}` // the library derives a readable title from the file name
  const { page } = await signedIn(browser, admin())
  const { page: guest } = await visitor(browser)

  // A file the website uses lists where it is used and offers no delete button.
  await page.goto('/admin/media')
  await page.getByRole('link').filter({ hasText: /Used in \d+/ }).first().click()
  await page.waitForURL(/\/admin\/media\/\d+$/)
  await expect(page.getByText('This file is in use, so it cannot be deleted.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Delete file' })).toHaveCount(0)

  // An unused upload can be deleted after confirmation.
  const png = await sharp({ create: { width: 800, height: 600, channels: 3, background: '#d1631f' } }).png().toBuffer()
  await page.goto('/admin/media')
  await page.getByLabel('Upload files').setInputFiles({ name: `e2e-delete-${id}.png`, mimeType: 'image/png', buffer: png })
  await expectSuccess(page, '1 file uploaded.')
  await page.getByRole('link').filter({ hasText: title }).click()
  await page.waitForURL(/\/admin\/media\/\d+$/)
  const publicUrl = (await page.locator('dt', { hasText: /^Public URL$/ }).locator('xpath=following-sibling::dd[1]').innerText()).trim()
  expect((await guest.request.get(publicUrl)).status()).toBe(200)

  await page.getByRole('button', { name: 'Delete file' }).click()
  await page.getByRole('button', { name: 'Delete permanently' }).click()
  await page.waitForURL(/\/admin\/media\?deleted=1$/)
  await expect(page.getByRole('link').filter({ hasText: title })).toHaveCount(0)

  // The stored file is gone as well: its address now returns 404.
  expect((await guest.request.get(publicUrl)).status()).toBe(404)
})
