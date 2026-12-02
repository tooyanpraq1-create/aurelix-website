import { type Page } from '@playwright/test'
import { admin, expect, expectFailure, expectSuccess, field, signedIn, test, uid, visitor } from './helpers'

const mainNavLinks = async (page: Page) =>
  (await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link').allInnerTexts()).map((t) => t.trim()).filter(Boolean)

test('TEST 06 · renaming, reordering and hiding header menu items changes the menu on every page', async ({ browser }) => {
  const id = uid()
  const renamed = `Newsroom ${id}`
  const { page } = await signedIn(browser, admin())
  const { page: guest } = await visitor(browser)

  await guest.goto('/en')
  const before = await mainNavLinks(guest)
  expect(before).toContain('News')
  expect(before).toContain('Quality')
  expect(before.indexOf('News')).toBeGreaterThan(before.indexOf('About'))

  await page.goto('/admin/navigation')
  const header = page.getByRole('region', { name: 'Main menu (header)' })
  const news = header.locator('li').filter({ has: page.getByRole('button', { name: 'Move News up', exact: true }) })
  await field(news, 'Label · TH').fill(`ห้องข่าว ${id}`)
  await field(news, 'Label · EN').fill(renamed) // the item's controls are named after this label
  await header.getByRole('button', { name: `Move ${renamed} up`, exact: true }).click() // now before "About"
  const quality = header.locator('li').filter({ has: page.getByRole('button', { name: 'Move Quality up', exact: true }) })
  await quality.getByRole('checkbox', { name: 'Visible' }).uncheck()
  await header.getByRole('button', { name: 'Save menu' }).click()
  await expectSuccess(page, 'Main menu saved. The website shows the new menu now.')

  for (const path of ['/en', '/en/about', '/en/products']) {
    await guest.goto(path)
    const links = await mainNavLinks(guest)
    expect(links, path).toContain(renamed)
    expect(links, path).not.toContain('News')
    expect(links, path).not.toContain('Quality')
    expect(links.indexOf(renamed), path).toBeLessThan(links.indexOf('About'))
  }
  await guest.goto('/th')
  const thai = guest.getByRole('navigation', { name: 'เมนูหลัก' })
  await expect(thai.getByRole('link', { name: `ห้องข่าว ${id}` })).toBeVisible()
  await thai.getByRole('link', { name: `ห้องข่าว ${id}` }).click()
  await expect(guest).toHaveURL(/\/th\/news$/)

  // Invalid links are refused and the live menu is unchanged.
  await page.reload()
  const renamedItem = header.locator('li').filter({ has: page.getByRole('button', { name: `Move ${renamed} up`, exact: true }) })
  await expect(field(renamedItem, 'Label · EN')).toHaveValue(renamed)
  const link = renamedItem.getByLabel(/^Link\*?$/).first()
  await link.fill('javascript:alert(1)')
  await header.getByRole('button', { name: 'Save menu' }).click()
  await expectFailure(header, 'Please correct the highlighted menu items.')
  await guest.goto('/en')
  expect(await mainNavLinks(guest)).toContain(renamed)
  expect(await guest.locator('a[href^="javascript:"]').count()).toBe(0)
})
