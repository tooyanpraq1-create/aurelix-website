import { admin, clickIntent, createProductDraft, expect, expectSuccess, field, signedIn, statusOf, test, uid, visitor } from './helpers'

test('TEST 04 · a new category can be published, products moved into it, and hiding it hides its products', async ({ browser }) => {
  const id = uid()
  const categoryName = `E2E Cable Glands ${id}`
  const productName = `E2E Gland Kit ${id}`
  const { page } = await signedIn(browser, admin())
  const { page: guest } = await visitor(browser)

  // Create the category as a draft first.
  await page.goto('/admin/categories/new')
  await field(page, 'Name · EN').fill(categoryName)
  await field(page, 'Name · TH').fill(`เคเบิลแกลนด์ ${id}`)
  await field(page, 'Description · EN').fill(`Cable glands and sealing kits created by the automated test ${id}.`)
  const categorySlug = await field(page, 'URL slug').inputValue()
  await clickIntent(page, 'save')
  await page.waitForURL(/\/admin\/categories\/\d+\?created=1$/)
  const categoryId = Number(new URL(page.url()).pathname.split('/').pop())
  expect(await statusOf(guest, `/en/products/category/${categorySlug}`)).toBe(404)
  await guest.goto('/en/products')
  await expect(guest.getByText(categoryName)).toHaveCount(0)

  // Publish it: the category page and the catalogue filter appear.
  await clickIntent(page, 'publish')
  await expectSuccess(page, `“${categoryName}” is published and visible on the website.`)
  expect(await statusOf(guest, `/en/products/category/${categorySlug}`)).toBe(200)
  await expect(guest.locator('h1')).toHaveText(categoryName)
  await guest.goto('/en/products')
  await expect(guest.getByText(categoryName).first()).toBeVisible()

  // A published product in another category, then moved into the new one.
  const { id: productId, slug } = await createProductDraft(page, { sku: `E2E-GL-${id}`.toUpperCase(), name: productName, summary: 'Sealing kit for test purposes.', category: 'Electrical Enclosures' })
  await clickIntent(page, 'publish')
  await expectSuccess(page, 'is published and visible on the website.')
  await guest.goto('/en/products/category/electrical-enclosures')
  await expect(guest.getByText(productName).first()).toBeVisible()

  await page.goto(`/admin/products/${productId}`)
  await field(page, 'Category').selectOption({ label: categoryName })
  await clickIntent(page, 'save')
  await expectSuccess(page, `“${productName}” was saved.`)

  await guest.goto(`/en/products/category/${categorySlug}`)
  await expect(guest.getByText(productName).first()).toBeVisible()
  await guest.goto('/en/products/category/electrical-enclosures')
  await expect(guest.getByText(productName)).toHaveCount(0)
  await guest.goto(`/en/products/${slug}`)
  await expect(guest.getByRole('link', { name: categoryName }).first()).toBeVisible()

  // Unpublishing the category hides the category page and the products in it.
  await page.goto(`/admin/categories/${categoryId}`)
  await clickIntent(page, 'unpublish')
  await expectSuccess(page, 'is unpublished and no longer visible on the website.')
  expect(await statusOf(guest, `/en/products/category/${categorySlug}`)).toBe(404)
  expect(await statusOf(guest, `/en/products/${slug}`)).toBe(404)
  await guest.goto('/en/products')
  await expect(guest.getByText(categoryName)).toHaveCount(0)

  // The product editor warns that its category is offline.
  await page.goto(`/admin/products/${productId}`)
  await expect(field(page, 'Category').locator('option:checked')).toHaveText(`${categoryName} (unpublished)`)
})
