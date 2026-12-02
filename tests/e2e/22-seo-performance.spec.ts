import fs from 'node:fs/promises'
import { expect, test, visitor } from './helpers'

/**
 * Technical SEO checks on every URL in the sitemap, and page-load measurements of the main pages.
 * The measurements come from a local production server (no network latency, no CDN), so they show the
 * cost of the pages themselves; real-world numbers depend on hosting.
 */

const attr = (html: string, re: RegExp) => html.match(re)?.[1]?.trim() ?? null
const decode = (s: string | null) => (s ?? '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')

test('SEO: every sitemap URL is indexable and has complete, consistent metadata', async ({ browser }) => {
  test.setTimeout(300_000)
  const { page } = await visitor(browser)
  const robots = await (await page.request.get('/robots.txt')).text()
  expect(robots).toMatch(/Sitemap: .+\/sitemap\.xml/)
  const xml = await (await page.request.get('/sitemap.xml')).text()
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!)
  expect(urls.length).toBeGreaterThan(30)

  const problems: string[] = []
  const titles = new Map<string, string>()
  const descriptions = new Map<string, string>()
  for (const url of urls) {
    const path = new URL(url).pathname
    const locale = path.split('/')[1]
    const res = await page.request.get(path)
    if (res.status() !== 200) {
      problems.push(`${path}: HTTP ${res.status()}`)
      continue
    }
    const html = await res.text()
    const title = decode(attr(html, /<title>([^<]*)<\/title>/))
    const description = decode(attr(html, /<meta name="description" content="([^"]*)"/))
    const canonical = attr(html, /<link rel="canonical" href="([^"]*)"/)
    const lang = attr(html, /<html[^>]* lang="([^"]+)"/)
    const h1s = (html.match(/<h1[\s>]/g) ?? []).length
    const robotsMeta = attr(html, /<meta name="robots" content="([^"]*)"/)
    if (!title) problems.push(`${path}: no <title>`)
    if (!description) problems.push(`${path}: no meta description`)
    if (canonical !== url) problems.push(`${path}: canonical is ${canonical}`)
    if (lang !== locale) problems.push(`${path}: <html lang="${lang}">`)
    if (h1s !== 1) problems.push(`${path}: ${h1s} <h1> elements`)
    if (robotsMeta && /noindex/.test(robotsMeta)) problems.push(`${path}: listed in the sitemap but marked noindex`)
    for (const hreflang of ['en', 'th', 'x-default']) if (!new RegExp(`hrefLang="${hreflang}"`, 'i').test(html)) problems.push(`${path}: no hreflang ${hreflang}`)
    if (!/<meta property="og:title"/.test(html)) problems.push(`${path}: no og:title`)
    if (!/<meta property="og:image"/.test(html)) problems.push(`${path}: no og:image`)
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try {
        JSON.parse(m[1]!)
      } catch {
        problems.push(`${path}: invalid JSON-LD`)
      }
    }
    // Duplicates within one language. (A Thai page without a translation repeats the English text on
    // purpose; the admin SEO overview lists those so they can be translated.)
    if (title) {
      const key = `${locale}|${title}`
      if (titles.has(key)) problems.push(`${path}: same title as ${titles.get(key)}`)
      titles.set(key, path)
    }
    if (description) {
      const key = `${locale}|${description}`
      if (descriptions.has(key)) problems.push(`${path}: same description as ${descriptions.get(key)}`)
      descriptions.set(key, path)
    }
  }

  // Pages that must stay out of search engines.
  for (const path of ['/admin/login', '/en/search?q=panel', '/en/products?q=panel']) {
    const res = await page.request.get(path)
    const html = await res.text()
    const meta = attr(html, /<meta name="robots" content="([^"]*)"/) ?? ''
    if (!/noindex/.test(meta) && !/noindex/.test(res.headers()['x-robots-tag'] ?? '')) problems.push(`${path}: not marked noindex`)
  }
  // Page 2 of the catalogue is a page of its own: self-referencing canonical and a distinct title.
  const page2 = await (await page.request.get('/en/products?page=2')).text()
  const page2Canonical = attr(page2, /<link rel="canonical" href="([^"]*)"/)
  if (!page2Canonical?.endsWith('/en/products?page=2')) problems.push(`/en/products?page=2: canonical is ${page2Canonical}`)
  if (!/Page 2/.test(decode(attr(page2, /<title>([^<]*)<\/title>/)))) problems.push('/en/products?page=2: title does not name the page')

  // Unknown addresses: HTTP 404 with a localized title.
  const missing = await page.request.get('/en/this-page-does-not-exist')
  expect(missing.status()).toBe(404)
  if (decode(attr(await missing.text(), /<title>([^<]*)<\/title>/)) !== 'Page not found | AURELIX Industrial Systems') problems.push('404 page: missing or wrong <title>')

  await fs.mkdir('test-results', { recursive: true })
  await fs.writeFile('test-results/seo-report.json', JSON.stringify({ urlsChecked: urls.length, problems }, null, 2))
  expect(problems, problems.join('\n')).toEqual([])
})

type Metrics = { path: string; ttfb: number; domContentLoaded: number; load: number; lcp: number; cls: number; requests: number; transferKB: number; jsKB: number; imageKB: number }

test('performance: load timings and page weight of the main pages (cold browser cache)', async ({ browser }) => {
  test.setTimeout(300_000)
  const paths = ['/en', '/th', '/en/products', '/en/products/ax-cp-plc-control-panel', '/en/manufacturing', '/en/news', '/en/contact']
  const results: Metrics[] = []
  for (const path of paths) {
    await (async () => {
      const { page, context } = await visitor(browser)
      await page.addInitScript(() => {
        const w = window as unknown as { __lcp: number; __cls: number }
        w.__lcp = 0
        w.__cls = 0
        new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.__lcp = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true })
        new PerformanceObserver((l) =>
          l.getEntries().forEach((e) => {
            const shift = e as PerformanceEntry & { value: number; hadRecentInput: boolean }
            if (!shift.hadRecentInput) w.__cls += shift.value
          }),
        ).observe({ type: 'layout-shift', buffered: true })
      })
      await page.goto(path, { waitUntil: 'load' })
      await page.waitForTimeout(1500) // let late images and layout shifts settle
      const m = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
        const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
        const size = (list: PerformanceResourceTiming[]) => list.reduce((n, r) => n + (r.transferSize || r.encodedBodySize || 0), 0)
        const w = window as unknown as { __lcp: number; __cls: number }
        return {
          ttfb: nav.responseStart - nav.requestStart,
          domContentLoaded: nav.domContentLoadedEventEnd,
          load: nav.loadEventEnd,
          lcp: w.__lcp,
          cls: w.__cls,
          requests: res.length + 1,
          transfer: size(res) + (nav.transferSize || nav.encodedBodySize || 0),
          js: size(res.filter((r) => r.initiatorType === 'script' || r.name.endsWith('.js'))),
          images: size(res.filter((r) => r.initiatorType === 'img' || /\/_next\/image|\.(webp|avif|png|jpe?g)/.test(r.name))),
        }
      })
      results.push({
        path,
        ttfb: Math.round(m.ttfb),
        domContentLoaded: Math.round(m.domContentLoaded),
        load: Math.round(m.load),
        lcp: Math.round(m.lcp),
        cls: Math.round(m.cls * 1000) / 1000,
        requests: m.requests,
        transferKB: Math.round(m.transfer / 1024),
        jsKB: Math.round(m.js / 1024),
        imageKB: Math.round(m.images / 1024),
      })
      await context.close()
    })()
  }
  await fs.mkdir('test-results', { recursive: true })
  await fs.writeFile('test-results/perf-report.json', JSON.stringify(results, null, 2))
  console.table(results)
  for (const r of results) {
    expect(r.lcp, `${r.path} LCP`).toBeLessThan(2500)
    expect(r.cls, `${r.path} CLS`).toBeLessThan(0.1)
    expect(r.jsKB, `${r.path} JavaScript`).toBeLessThan(350)
  }
})
