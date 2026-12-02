# 07 — SEO report

Technical search engine optimisation built into the website, the tools editors get in the CMS, the checks that
were run and what remains to do before launch. Results are from the automated crawl in
[`tests/e2e/22-seo-performance.spec.ts`](../tests/e2e/22-seo-performance.spec.ts) against the production build
(see the [testing report](06-testing-report.md)).

## Result of the automated crawl

| Check (every URL in `sitemap.xml`, both languages) | Result |
| --- | --- |
| URLs checked | **76** (38 pages × EN/TH: the demonstration content and two products published by the tests) |
| HTTP 200, exactly one `<h1>`, `<html lang>` matching the URL language | all pass |
| `<title>` and meta description present; no duplicate title or description within a language | all pass |
| Canonical URL equals the sitemap URL | all pass |
| `hreflang` links for `en`, `th` and `x-default` | all pass |
| Open Graph title and image | all pass |
| JSON-LD parses as valid JSON | all pass |
| Listed in the sitemap but `noindex` | none |
| `noindex` on sign-in, site search and catalogue keyword searches | pass |
| Page 2 of the catalogue: own canonical URL and title | pass |
| Unknown address returns HTTP 404 with a localized title and `noindex` | pass |

Problems found: **0**. The crawl writes its result to `test-results/seo-report.json`.

## URL structure and languages

- Every public page exists in English and Thai under a language prefix: `/en/products/…`, `/th/products/…`.
  Readable slugs come from the CMS (generated from the English name, editable; unique per type).
- `/` and other addresses without a language redirect (HTTP 307) to the default language set in *Site settings*.
- Each page links to its other language with `hreflang` (`en`, `th`) and `x-default` (English); the language
  switcher in the header goes to the same page in the other language.
- `<html lang>` is `en` or `th`; Thai text uses a Thai typeface (IBM Plex Sans Thai) so it renders correctly on
  every system.

## Metadata

- **Title**: the editor's SEO title, otherwise `Name | Company` (with the SKU for products when it fits), chosen to
  stay within about 60 characters. Thai pages use the Thai company name.
- **Description**: the editor's meta description, otherwise the short summary, excerpt or page description,
  shortened to 170 characters.
- **Canonical URL** on every page, built from `SITE_URL`. Page 2 and later of the catalogue, category and news
  listings have their own canonical URL and a title with the page number; keyword search results and filtered news
  are `noindex, follow`; sorting is canonicalised to the listing.
- **Open Graph and Twitter cards** with title, description, URL, language and an image (the item's image, the page's
  sharing image or the default sharing image from *Site settings*).
- **Robots**: editors can set *Hide from search engines* per page or item; such URLs get `noindex` and are left out
  of the sitemap. Admin pages, previews and sign-in send `X-Robots-Tag: noindex, nofollow`.

## Sitemap and robots.txt

- `/sitemap.xml` is generated from the database on request: published, indexable CMS pages, published categories,
  published products in published categories, published news articles and projects — each in both languages with
  language alternates and the last-modified date. Drafts, unpublished, archived and preview URLs never appear.
- `/robots.txt` allows the site, disallows `/admin`, the preview paths and `/lang-redirect`, and names the sitemap.
  Both use `SITE_URL` at run time.

## Structured data (JSON-LD)

| Page | Types |
| --- | --- |
| Home | `Organization` (name, URL, logo, contact details, social profiles), `WebSite` with `SearchAction` for the site search |
| All inner pages | `BreadcrumbList` matching the visible breadcrumb |
| Product | `Product` with name, SKU, description, images, brand and the specification rows as `additionalProperty` |
| News article | `NewsArticle` with headline, dates, image, author and publisher |

Products deliberately have no `offers`, prices or ratings: the site sells nothing online and must not invent
reviews. Search engines therefore will not show price or star rich results.

## Content and HTML

- One `<h1>` per page and a logical heading order (checked by the crawl and by axe).
- Images are served by Next.js image optimisation as AVIF or WebP in responsive sizes, lazy-loaded below the fold,
  with the main image preloaded. Alternative text is maintained per image in English and Thai in the media
  library.
- Internal links between related products, categories, projects and articles; breadcrumbs on all inner pages.
- Pages are rendered on the server and cached; content is in the HTML, not loaded by JavaScript.

## Page speed

Measured on the main pages with a cold browser cache against the local production server (no network latency):

| Page | Largest Contentful Paint | Cumulative Layout Shift | JavaScript | Requests |
| --- | --- | --- | --- | --- |
| `/en` | 144 ms | 0 | 153 KB | 34 |
| `/th` | 160 ms | 0.006 | 153 KB | 38 |
| `/en/products` | 164 ms | 0 | 153 KB | 47 |
| Product page | 116 ms | 0 | 153 KB | 39 |
| `/en/manufacturing` | 116 ms | 0 | 153 KB | 33 |
| `/en/news` | 88 ms | 0 | 153 KB | 40 |
| `/en/contact` | 108 ms | 0 | 153 KB | 29 |

Budgets checked by the test: LCP under 2.5 s, CLS under 0.1, JavaScript under 350 KB (compressed transfer sizes).
Real visitors will see higher numbers because of network latency; the result shows that the pages themselves are
light. Field data should be checked in Google Search Console after launch.

## SEO tools in the CMS

- Every editor (pages, products, categories, projects, news) has a **Search engines & sharing** section with a live
  preview of the search result in English and Thai, character guidance (title up to 60, description 50–160
  characters), a sharing image and *Hide from search engines*.
- The **SEO overview** (`/admin/seo`) lists every page and item with the effective title and description in both
  languages, whether it is in the sitemap, and what to improve (missing or too long texts, missing Thai text,
  missing sharing image). It uses the same functions as the public pages, so it cannot drift from what search engines
  receive.

## Before launch

1. Set `SITE_URL` to the real domain (the SEO overview warns while it points to `localhost`).
2. Replace the demonstration content; write a unique title and description for the important pages and check the
   SEO overview until it shows no open items.
3. Replace the computer-generated images and give every image alternative text in both languages.
4. Verify the domain in Google Search Console (and Bing Webmaster Tools), submit `/sitemap.xml`, and check the
   *Pages* and *Core Web Vitals* reports after a few weeks.
5. If analytics are added later, add a cookie consent banner first (not included).
