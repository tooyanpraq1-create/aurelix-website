import { type Locator } from '@playwright/test'
import { admin, expect, expectSuccess, field, formatBangkok, signedIn, test, uid, visitor } from './helpers'

// The inner locator of `has` is matched inside each form, so it is built from the page, not from `scope`.
const inquiryForm = (scope: Locator) => scope.locator('form').filter({ has: scope.page().getByRole('button', { name: 'Send inquiry' }) })

test('TEST 07 · contact and product inquiries are validated, stored and handled in the admin inbox', async ({ browser }) => {
  const id = uid()
  const name = `E2E Visitor ${id}`
  const subject = `Enclosure quotation ${id}`
  const { page: guest } = await visitor(browser)
  const { page } = await signedIn(browser, admin())

  // Validation: an empty form is refused with field messages and nothing is stored.
  await guest.goto('/en/contact')
  const form = inquiryForm(guest.locator('body'))
  await form.getByRole('button', { name: 'Send inquiry' }).click()
  await expect(form.getByRole('alert').filter({ hasText: /\S/ }).first()).toBeVisible()
  await expect(field(form, 'Full name')).toHaveAttribute('aria-invalid', 'true')

  // A complete general inquiry; the message contains markup that must be shown as text, not run.
  await field(form, 'Full name').fill(name)
  await field(form, 'Company').fill('Test Fabrication Co., Ltd.')
  await field(form, 'Email').fill(`visitor.${id}@example.com`)
  await field(form, 'Phone').fill('+66 2 000 0000')
  await field(form, 'Country').fill('Thailand')
  await field(form, 'Department').selectOption({ label: 'Sales & products' })
  await field(form, 'Subject').fill(subject)
  await field(form, 'Message').fill(`We need 40 wall-mount enclosures, 600 × 400 × 200 mm. <img src=x onerror="window.__xss=1"> ${id}`)
  await form.getByRole('checkbox').check()
  const t0 = new Date()
  await form.getByRole('button', { name: 'Send inquiry' }).click()
  const confirmation = guest.getByRole('status').filter({ hasText: 'Reference number' })
  await expect(confirmation).toBeVisible()
  const reference = (await confirmation.innerText()).match(/INQ-\d{6}/)?.[0]
  expect(reference).toBeTruthy()
  const t1 = new Date()

  // The inbox lists it as new, with the time it was received (shown in Thailand time).
  await page.goto(`/admin/inquiries?q=${encodeURIComponent(reference!)}`)
  const row = page.getByRole('row').filter({ hasText: reference! })
  await expect(row).toHaveCount(1)
  await expect(row).toContainText(name)
  await expect(row).toContainText(subject)
  await expect(row).toContainText('New')
  await row.getByRole('link', { name: reference! }).click()

  await expect(page.locator('h1')).toContainText(reference!)
  await expect(page.getByText(`visitor.${id}@example.com`).first()).toBeVisible()
  await expect(page.getByText(/We need 40 wall-mount enclosures/)).toContainText('<img src=x onerror=')
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined()
  // The stored time lies between t0 and t1, so it is shown as one of their minutes.
  const received = (await page.locator('dt', { hasText: /^Received$/ }).locator('xpath=following-sibling::dd[1]').innerText()).trim()
  expect([formatBangkok(t0), formatBangkok(t1)]).toContain(received)

  // Opening it marks it as read; the team can add notes and close it.
  await expect(page.locator('h1')).toContainText('Read')
  await field(page, 'Add an internal note').fill(`Called back, sending quotation ${id}`)
  await page.getByRole('button', { name: 'Add note' }).click()
  await expectSuccess(page, 'Note added.')
  await expect(page.getByText(`Called back, sending quotation ${id}`)).toBeVisible()
  await page.getByRole('button', { name: 'Close inquiry' }).click()
  await expectSuccess(page, `${reference} closed.`)
  await page.reload()
  await expect(page.locator('h1')).toContainText('Closed')
  await expect(page.getByText(`Called back, sending quotation ${id}`)).toBeVisible()

  // A product inquiry from the product page carries the product reference.
  await guest.goto('/en/products/ax-wm-wall-mount-steel-enclosure')
  const productForm = inquiryForm(guest.locator('#inquiry'))
  await expect(productForm).toContainText('AX-WM')
  await field(productForm, 'Full name').fill(`${name} (product)`)
  await field(productForm, 'Email').fill(`buyer.${id}@example.com`)
  await field(productForm, 'Message').fill(`Please send the datasheet and lead time ${id}.`)
  await productForm.getByRole('checkbox').check()
  await productForm.getByRole('button', { name: 'Send inquiry' }).click()
  const second = guest.getByRole('status').filter({ hasText: 'Reference number' })
  await expect(second).toBeVisible()
  const productRef = (await second.innerText()).match(/INQ-\d{6}/)![0]

  await page.goto(`/admin/inquiries?q=${encodeURIComponent(productRef)}`)
  await page.getByRole('link', { name: productRef }).click()
  await expect(page.getByText(/^Product inquiry/).first()).toBeVisible()
  await expect(page.getByRole('link', { name: /AX-WM/ }).first()).toBeVisible()
  await expect(page.getByText('/en/products/ax-wm-wall-mount-steel-enclosure').first()).toBeVisible()
})
