import { admin, clickIntent, expect, expectFailure, expectSuccess, field, signedIn, statusOf, test, uid, visitor } from './helpers'

test('TEST 05 · a news article is private as a draft and published to the news list, article page and sitemap', async ({ browser }) => {
  const id = uid()
  const title = `E2E plant open day ${id}`
  const excerpt = `Visitors toured the panel assembly hall during the open day ${id}.`
  const { page } = await signedIn(browser, admin())
  const { page: guest } = await visitor(browser)

  await page.goto('/admin/news/new')
  await field(page, 'Title · EN').fill(title)
  await field(page, 'Title · TH').fill(`วันเปิดโรงงาน ${id}`)
  const slug = await field(page, 'URL slug').inputValue()
  await field(page, 'News category').selectOption({ index: 1 })

  // Publishing without text is refused by the server.
  await clickIntent(page, 'publish')
  await expectFailure(page, 'The article cannot be published yet. Please complete the highlighted fields.')
  await expect(page.getByText('Article text is required before publishing')).toBeVisible()

  await field(page, 'Excerpt · EN').fill(excerpt)
  await field(page, 'Body · EN').fill(`## Programme ${id}\n\nGuided tours of **sheet-metal fabrication** and panel wiring.\n\n- Laser cutting\n- Powder coating`)
  await clickIntent(page, 'save')
  await page.waitForURL(/\/admin\/news\/\d+\?created=1$/)
  const articleId = Number(new URL(page.url()).pathname.split('/').pop())

  // Draft: hidden from visitors.
  expect(await statusOf(guest, `/en/news/${slug}`)).toBe(404)
  await guest.goto('/en/news')
  await expect(guest.getByText(title)).toHaveCount(0)

  // Preview for signed-in users.
  await page.goto(`/en/preview/article/${articleId}`)
  await expect(page.locator('h1')).toHaveText(title)

  // Publish.
  await page.goto(`/admin/news/${articleId}`)
  await clickIntent(page, 'publish')
  await expectSuccess(page, `“${title}” is published and visible on the website.`)

  await guest.goto('/en/news')
  await expect(guest.getByRole('link', { name: title }).first()).toBeVisible()
  expect(await statusOf(guest, `/en/news/${slug}`)).toBe(200)
  await expect(guest.locator('h1')).toHaveText(title)
  await expect(guest.getByRole('heading', { level: 2, name: `Programme ${id}` })).toBeVisible()
  await expect(guest.locator('strong', { hasText: 'sheet-metal fabrication' })).toBeVisible()
  expect(await (await guest.request.get('/sitemap.xml')).text()).toContain(`/en/news/${slug}`)

  // Archiving removes it again.
  await page.goto(`/admin/news/${articleId}`)
  await clickIntent(page, 'archive')
  await expectSuccess(page, 'is archived.')
  expect(await statusOf(guest, `/en/news/${slug}`)).toBe(404)
  await guest.goto('/en/news')
  await expect(guest.getByText(title)).toHaveCount(0)
})
