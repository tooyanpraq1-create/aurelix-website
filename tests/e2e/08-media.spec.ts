import sharp from 'sharp'
import { admin, expect, expectFailure, expectSuccess, field, signedIn, test, uid, visitor } from './helpers'

test('TEST 08 · uploaded images are converted, stored, described and offered for use in content', async ({ browser }) => {
  const id = uid()
  const fileBase = `e2e-upload-${id}`
  const title = `e2e upload ${id}` // the library derives a readable title from the file name
  const alt = `Blue test panel ${id}`
  const { page } = await signedIn(browser, admin())
  const { page: guest } = await visitor(browser)
  const png = await sharp({ create: { width: 1600, height: 900, channels: 3, background: '#1f4fd1' } }).png().toBuffer()

  await page.goto('/admin/media')
  await page.getByLabel('Upload files').setInputFiles({ name: `${fileBase}.png`, mimeType: 'image/png', buffer: png })
  await expectSuccess(page, '1 file uploaded.')
  const card = page.getByRole('link').filter({ hasText: title })
  await expect(card).toHaveCount(1)
  await card.click()
  await page.waitForURL(/\/admin\/media\/\d+$/)

  // Stored as WebP (metadata removed) and served from a public, cacheable URL.
  const publicUrl = (await page.locator('dt', { hasText: /^Public URL$/ }).locator('xpath=following-sibling::dd[1]').innerText()).trim()
  expect(publicUrl).toMatch(/^\/media\/.+\.webp$/)
  const res = await guest.request.get(publicUrl)
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toBe('image/webp')
  const meta = await sharp(await res.body()).metadata()
  expect(meta.format).toBe('webp')
  expect(meta.width).toBe(1600)
  expect(meta.exif).toBeUndefined()

  // Alternative text is saved in the database.
  await field(page, 'Alternative text · EN').fill(alt)
  await field(page, 'Alternative text · TH').fill(`แผงทดสอบสีน้ำเงิน ${id}`)
  await page.getByRole('button', { name: 'Save details' }).click()
  await expectSuccess(page, 'File details saved.')
  await page.reload()
  await expect(field(page, 'Alternative text · EN')).toHaveValue(alt)

  // The library search finds it, and the media picker in the editors offers it.
  await page.goto(`/admin/media?q=${encodeURIComponent(alt)}`)
  await expect(page.getByRole('link').filter({ hasText: title })).toHaveCount(1)
  await page.goto('/admin/products/new')
  await page.getByRole('button', { name: 'Add images' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Search the library').fill(fileBase)
  await dialog.getByRole('button', { name: 'Search' }).click()
  await expect(dialog.locator('ul[aria-label="Files"] button')).toHaveCount(1)
  await expect(dialog.locator('ul[aria-label="Files"]')).toContainText(title)

  // A file whose content is not really an image is refused, whatever its name says.
  await page.goto('/admin/media')
  await page.getByLabel('Upload files').setInputFiles({ name: `fake-${id}.png`, mimeType: 'image/png', buffer: Buffer.from('<html><script>alert(1)</script></html>') })
  await expectFailure(page, `fake-${id}.png:`)
  await page.goto('/admin/media')
  await expect(page.getByRole('link').filter({ hasText: `fake ${id}` })).toHaveCount(0)
  await expect(page.getByRole('link').filter({ hasText: title })).toHaveCount(1)

  // Unknown media paths are a plain 404, and path traversal is not possible.
  expect((await guest.request.get('/media/does-not-exist.webp')).status()).toBe(404)
  expect([400, 404]).toContain((await guest.request.get('/media/..%2F..%2F.env')).status())
})
