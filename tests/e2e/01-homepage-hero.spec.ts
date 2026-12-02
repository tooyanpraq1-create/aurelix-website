import { admin, clickIntent, expect, expectFailure, expectSuccess, field, signedIn, test, uid, visitor } from './helpers'

test('TEST 01 · homepage hero: save keeps it private, preview shows it, publish shows it to visitors in EN and TH', async ({ browser }) => {
  const id = uid()
  const headingEn = `Precision you can measure ${id}`
  const headingTh = `ความแม่นยำที่วัดผลได้ ${id}`
  const { page } = await signedIn(browser, admin())
  const { page: guest } = await visitor(browser)

  await guest.goto('/en')
  const liveBefore = (await guest.locator('h1').first().innerText()).trim()
  expect(liveBefore.length).toBeGreaterThan(0)

  await page.goto('/admin/pages/home')
  const hero = page.locator('li.adm-card').filter({ hasText: 'Hero' }).first()
  const toggle = hero.locator('button[aria-expanded]').first()
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
  await field(hero, 'Heading · EN').fill(headingEn)
  await field(hero, 'Heading · TH').fill(headingTh)

  // "Save changes" stores a working copy only.
  await clickIntent(page, 'save')
  await expectSuccess(page, 'Changes saved. They are not live yet')
  await guest.goto('/en')
  await expect(guest.locator('h1').first()).toHaveText(liveBefore)

  // The signed-in preview shows the working copy.
  await page.goto('/en/preview/page/home')
  await expect(page.locator('h1').first()).toHaveText(headingEn)
  await page.goto('/th/preview/page/home')
  await expect(page.locator('h1').first()).toHaveText(headingTh)

  // "Publish changes" makes it live for visitors, in both languages, on the first request.
  await page.goto('/admin/pages/home')
  await clickIntent(page, 'publish')
  await expectSuccess(page, 'is published. The website now shows this version.')
  await guest.goto('/en')
  await expect(guest.locator('h1').first()).toHaveText(headingEn)
  await guest.goto('/th')
  await expect(guest.locator('h1').first()).toHaveText(headingTh)

  // The editor reloads the stored value from the database.
  await page.reload()
  const heroAgain = page.locator('li.adm-card').filter({ hasText: 'Hero' }).first()
  const toggleAgain = heroAgain.locator('button[aria-expanded]').first()
  if ((await toggleAgain.getAttribute('aria-expanded')) !== 'true') await toggleAgain.click()
  await expect(field(heroAgain, 'Heading · EN')).toHaveValue(headingEn)
  await expect(field(heroAgain, 'Heading · TH')).toHaveValue(headingTh)

  // Validation: the heading is required, so an empty heading is refused and nothing changes publicly.
  await field(heroAgain, 'Heading · EN').fill('')
  await clickIntent(page, 'publish')
  await expectFailure(page, 'The page cannot be published yet. Please complete the highlighted fields.')
  await guest.goto('/en')
  await expect(guest.locator('h1').first()).toHaveText(headingEn)
})
