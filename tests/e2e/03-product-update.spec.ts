import { admin, clickIntent, createProductDraft, expect, expectSuccess, field, signedIn, statusOf, test, uid, visitor } from './helpers'

test('TEST 03 · editing a published product updates the public page, the catalogue and search', async ({ browser }) => {
  const id = uid()
  const sku = `E2E-UPD-${id}`.toUpperCase()
  const original = `E2E Terminal Enclosure ${id}`
  const renamed = `E2E Terminal Enclosure Mk II ${id}`
  const newSummary = `Updated summary written by the automated test ${id}.`
  const { page } = await signedIn(browser, admin())
  const { page: guest } = await visitor(browser)

  const { id: productId, slug } = await createProductDraft(page, { sku, name: original, summary: 'First summary.', category: 'Electrical Enclosures' })
  await clickIntent(page, 'publish')
  await expectSuccess(page, 'is published and visible on the website.')
  expect(await statusOf(guest, `/en/products/${slug}`)).toBe(200)
  await expect(guest.locator('h1')).toHaveText(original)

  // Change the name, summary and add a specification row; a published product is updated directly.
  await page.goto(`/admin/products/${productId}`)
  await field(page, 'Product name · EN').fill(renamed)
  await field(page, 'Short summary · EN').fill(newSummary)
  await page.getByRole('button', { name: 'Add specification row' }).click()
  const spec = page.getByRole('group', { name: 'Specification row 1' })
  await field(spec, 'Label · EN').fill('Protection rating')
  await field(spec, 'Value · EN').fill(`IP66 ${id}`)
  await expect(field(page, 'URL slug')).toHaveValue(slug) // renaming keeps the existing URL
  await clickIntent(page, 'save')
  await expectSuccess(page, `“${renamed}” was saved.`)

  // Visitors see the new content immediately, at the same URL.
  expect(await statusOf(guest, `/en/products/${slug}`)).toBe(200)
  await expect(guest.locator('h1')).toHaveText(renamed)
  await expect(guest.getByText(newSummary).first()).toBeVisible()
  await expect(guest.getByRole('cell', { name: `IP66 ${id}` }).or(guest.getByText(`IP66 ${id}`)).first()).toBeVisible()
  await guest.goto('/en/products/category/electrical-enclosures')
  await expect(guest.getByText(renamed).first()).toBeVisible()
  await guest.goto(`/en/products?q=${encodeURIComponent(sku)}`)
  await expect(guest.getByText(renamed).first()).toBeVisible()

  // The stored values survive a reload of the editor.
  await page.reload()
  await expect(field(page, 'Product name · EN')).toHaveValue(renamed)
  await expect(field(page.getByRole('group', { name: 'Specification row 1' }), 'Value · EN')).toHaveValue(`IP66 ${id}`)

  // Unpublishing takes it offline again.
  await clickIntent(page, 'unpublish')
  await expectSuccess(page, 'is unpublished and no longer visible on the website.')
  expect(await statusOf(guest, `/en/products/${slug}`)).toBe(404)
  await guest.goto(`/en/products?q=${encodeURIComponent(sku)}`)
  await expect(guest.getByText(renamed)).toHaveCount(0)
})
