import { admin, clickIntent, createProductDraft, expect, expectFailure, expectSuccess, field, signedIn, statusOf, test, uid, visitor } from './helpers'

test('TEST 02 · a new product stays hidden as a draft and appears everywhere once published', async ({ browser }) => {
  const id = uid()
  const name = `E2E Junction Box ${id}`
  const nameTh = `กล่องต่อสายทดสอบ ${id}`
  const sku = `E2E-JB-${id}`.toUpperCase()
  const { page } = await signedIn(browser, admin())
  const { page: guest } = await visitor(browser)

  // Publishing rules are enforced on the server: a product without a category or image cannot be published.
  await page.goto('/admin/products/new')
  await field(page, 'SKU / model code').fill(`${sku}-X`)
  await field(page, 'Product name · EN').fill(`${name} incomplete`)
  await clickIntent(page, 'publish')
  await expectFailure(page, 'The product cannot be published yet. Please complete the highlighted fields.')
  await expect(page.getByText('At least one image is required before publishing')).toBeVisible()

  const { id: productId, slug } = await createProductDraft(page, {
    sku,
    name,
    nameTh,
    summary: `Compact junction box used by the automated test ${id}.`,
    category: 'Electrical Enclosures',
  })
  await expect(page.getByText('Product created. Continue editing, preview it, or publish it when it is ready.')).toBeVisible()

  // Draft: not reachable, not listed, not searchable, not in the sitemap.
  expect(await statusOf(guest, `/en/products/${slug}`)).toBe(404)
  await guest.goto(`/en/products?q=${encodeURIComponent(sku)}`)
  await expect(guest.getByText(name)).toHaveCount(0)
  await guest.goto('/en/products/category/electrical-enclosures')
  await expect(guest.getByText(name)).toHaveCount(0)
  await guest.goto(`/en/search?q=${encodeURIComponent(name)}`)
  await expect(guest.getByText(name)).toHaveCount(0)
  expect(await (await guest.request.get('/sitemap.xml')).text()).not.toContain(`/products/${slug}`)

  // Signed-in users can preview the draft.
  await page.goto(`/en/preview/product/${productId}`)
  await expect(page.locator('h1')).toHaveText(name)

  // Publish.
  await page.goto(`/admin/products/${productId}`)
  await clickIntent(page, 'publish')
  await expectSuccess(page, `“${name}” is published and visible on the website.`)

  expect(await statusOf(guest, `/en/products/${slug}`)).toBe(200)
  await expect(guest.locator('h1')).toHaveText(name)
  expect(await statusOf(guest, `/th/products/${slug}`)).toBe(200)
  await expect(guest.locator('h1')).toHaveText(nameTh)
  await guest.goto('/en/products/category/electrical-enclosures')
  await expect(guest.getByText(name).first()).toBeVisible()
  await guest.goto(`/en/products?q=${encodeURIComponent(sku)}`)
  await expect(guest.getByText(name).first()).toBeVisible()
  await guest.goto(`/en/search?q=${encodeURIComponent(name)}`)
  await expect(guest.getByText(name).first()).toBeVisible()
  expect(await (await guest.request.get('/sitemap.xml')).text()).toContain(`/en/products/${slug}`)

  // The admin list shows the new status.
  await page.goto(`/admin/products?q=${encodeURIComponent(sku)}`)
  const row = page.getByRole('row').filter({ hasText: name })
  await expect(row).toHaveCount(1)
  await expect(row).toContainText('Published')
})
