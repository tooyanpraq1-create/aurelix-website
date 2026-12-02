# 06 — Testing report

What was tested, how, and what the final run on **2 December 2026** showed. Every number below comes from a real
run in the development container; nothing is estimated. The raw results are written by `npm run test:e2e` to
`test-results/` (`e2e-report.json`, `a11y-report.json`, `seo-report.json`, `perf-report.json` and the screenshots
in `test-results/screens/`).

## Result of the final run

| Check | How | Result |
| --- | --- | --- |
| Type check | `npm run typecheck` (TypeScript 5.9, strict) | 0 errors |
| Lint | `npm run lint` (ESLint with the Next.js rules) | 0 problems |
| Unit tests | `npm test` (Vitest 5.1) | **64 of 64 passed** |
| End-to-end tests, including the mandatory TEST 01–10 | `npm run test:e2e` (Playwright 1.63, Chromium 158) against the production build, uploaded files kept in the database with the 4 MB limit used on Vercel | **21 of 21 passed in 5.1 min** |
| Media tests with files on disk (self-hosted default) | `npm run test:e2e -- 08- 11-` | **3 of 3 passed** |
| Deployment script for Vercel + Supabase | `npm run db:deploy` against an empty database set up like Supabase | migrations, Data API lock-down, demonstration content and first administrator; a second run changes nothing (see [below](#free-hosting-on-vercel-and-supabase)) |
| Accessibility | axe-core 4.14 with all WCAG 2.0, 2.1 and 2.2 level A and AA rules | **0 violations on 104 pages and page states** |
| Responsive layout | 4 screen sizes × 15 public pages and 13 admin screens | no sideways scrolling, no text below 10.5 px; screenshots saved |
| SEO | every URL in the sitemap, both languages | **76 URLs checked, 0 problems** |
| Performance | 7 main pages, cold browser cache | all within budget (see below) |
| Dependencies | `npm audit --omit=dev` | 0 known vulnerabilities |

## Test environment

- Linux container, Node.js 22.23, PostgreSQL 16.15, Next.js 16.4.6 **production build** served by `next start`.
- Browser: Chromium 158 as bundled with Playwright 1.63; desktop profile unless a test sets a screen size;
  locale en-GB, time zone Asia/Bangkok.
- A separate test database. `npm run test:e2e` ([`scripts/e2e/run.ts`](../scripts/e2e/run.ts)) empties it,
  applies the migration, loads the demonstration content, creates one administrator and one editor with random
  one-time passwords, builds the application and runs the tests one after another. Each test creates its own
  records with unique names, so the tests do not depend on each other's data.
- The final run kept uploaded files in the database with a 4 MB upload limit (`MEDIA_STORAGE=database
  UPLOAD_LIMIT_MB=4`), as on Vercel. The media tests were repeated with the self-hosted default (files on disk,
  images up to 10 MB and documents up to 20 MB).

How to repeat the checks:

```bash
npm run typecheck && npm run lint && npm test
npm run test:e2e                 # resets the test database, builds, runs all browser tests
npm run test:e2e -- --no-build   # reuse the last production build
```

## Mandatory tests TEST 01–10

All ten run in a real browser against the production build, as an administrator and as a visitor in separate
browser sessions, and check the result on the public website — not only in the admin.

| Test | What it does | Result |
| --- | --- | --- |
| [TEST 01](../tests/e2e/01-homepage-hero.spec.ts) Homepage hero | Changes the hero heading in English and Thai. *Save changes* keeps the website unchanged; the signed-in preview shows the change; *Publish changes* shows it to visitors in both languages on the first request; reloading the editor shows the stored values; an empty heading is refused and the website keeps the published version. | Passed |
| [TEST 02](../tests/e2e/02-product-publish.spec.ts) New product | Publishing without category or image is refused by the server. As a draft the product is not reachable (404), not in the catalogue, the search or the sitemap; signed-in users can preview it. After publishing it appears on its page, in the catalogue, its category, the search and the sitemap, and the admin list shows the new status. | Passed |
| [TEST 03](../tests/e2e/03-product-update.spec.ts) Product update | Changes name, summary and a specification row of a published product. Visitors see the change immediately at the same address, in the catalogue and in the search; the values survive a reload; unpublishing takes the page offline. | Passed |
| [TEST 04](../tests/e2e/04-category.spec.ts) Categories | Creates a category as a draft, publishes it (category page and catalogue tab appear), moves a published product into it. Unpublishing the category hides its page and its products; the product editor warns that the category is offline. | Passed |
| [TEST 05](../tests/e2e/05-news.spec.ts) News | Publishing without text is refused. The draft is hidden from visitors and visible in the preview; once published it appears in the news list, on its page and in the sitemap; archiving removes it again. | Passed |
| [TEST 06](../tests/e2e/06-navigation.spec.ts) Navigation | Renames (EN and TH), reorders and hides header menu items; the menu changes on every page in both languages. An invalid link is refused and the live menu stays unchanged. | Passed |
| [TEST 07](../tests/e2e/07-inquiries.spec.ts) Inquiries | An empty form is refused with field messages. A complete inquiry gets a reference number and appears in the admin inbox with the time in Bangkok time; script markup in the message is shown as text and not executed. Opening it marks it as read; a note is added and the inquiry closed; a product inquiry carries the product. | Passed |
| [TEST 08](../tests/e2e/08-media.spec.ts) Media | An uploaded PNG is stored as WebP without EXIF data and served from a public address; alternative text in English and Thai is saved; the library search and the media picker in the editors find it. A text file named `.png` is refused; unknown media paths and path traversal return 404. | Passed |
| [TEST 09](../tests/e2e/09-security.spec.ts) Security (4 tests) | Without a valid session (none, or a made-up cookie) admin pages, previews and admin actions are refused. An editor cannot open administrator pages, and replaying an administrator's captured requests as the editor or anonymously changes nothing. A request from another site (`Origin: https://evil.example`) with an administrator's cookie is refused. Sign-in errors are identical for existing and unknown accounts, repeated failures are throttled, the session cookie is HttpOnly and SameSite, a `next` address on another site is ignored, and after signing out the old cookie no longer works. Security headers are present on public and admin pages. | Passed |
| [TEST 10](../tests/e2e/10-consistency.spec.ts) Consistency | Publishes a page change and a new product, then checks them after repeated reloads, after signing out and in, and after a real server restart (a second `next start` process that is stopped and started again). A change made through the restarted server is stored and survives another restart; the administrator's session survives it too. | Passed |

## Further end-to-end tests

| Test | What it checks | Result |
| --- | --- | --- |
| [Admin workflows](../tests/e2e/11-admin-workflows.spec.ts) (2 tests, added in the functional review) | An administrator creates an editor account; the editor signs in and works with products but cannot open *Users*; deactivating the account signs the editor out immediately and the account can no longer sign in (generic message). A media file in use offers no delete button; an unused upload is deleted after confirmation and its public address then returns 404. | Passed |
| [Accessibility](../tests/e2e/20-accessibility.spec.ts) (2 tests) | axe-core on every sitemap URL, the search and 404 pages, the contact form with errors, the open mobile menu, 21 admin screens, the open media picker and the sign-in page. Keyboard: the skip link is the first stop and moves focus to the content, focused controls show an outline, and the mobile menu opens with Enter, reports its state and closes with Escape. | Passed |
| [Responsive](../tests/e2e/21-responsive.spec.ts) (2 tests) | 15 public pages (including Thai pages, search and 404) and 13 admin screens at 390 × 844, 768 × 1024, 1366 × 768 and 1920 × 1080: no horizontal scrolling and no visible text under 10.5 px; full-page screenshots after loading lazy images. | Passed |
| [SEO and performance](../tests/e2e/22-seo-performance.spec.ts) (2 tests) | The crawl described in the [SEO report](07-seo-report.md), and load measurements of the main pages. | Passed |

## Unit tests (64)

| Area | Tests | Covers |
| --- | --- | --- |
| Security ([`security.test.tsx`](../tests/unit/security.test.tsx)) | 8 | Redirect targets after sign-in (no open redirect), visitor address behind trusted proxies only, link allow-list for menus, buttons and sections, Markdown without raw HTML or unsafe links |
| SEO ([`seo.test.ts`](../tests/unit/seo.test.ts)) | 10 | Title building and shortening, Thai character counting (combining marks), fallbacks between custom SEO fields, summary and English text, Thai completeness checks |
| Storage ([`storage.test.ts`](../tests/unit/storage.test.ts)) | 9 | Images re-encoded as WebP with random names and limited to 3200 px; SVG, HTML, executables and macro-enabled Office files refused whatever their name; PDFs recognised by content; safe download names; reading stored files back; the configured upload limit in the message; files kept in the database with `MEDIA_STORAGE=database` |
| Runtime settings ([`runtime-env.test.ts`](../tests/unit/runtime-env.test.ts)) | 12 | Defaults for a server of your own and for Vercel, explicit settings winning, invalid values refused; database TLS following libpq's `sslmode` (local without TLS, remote always encrypted, certificate checks with a CA or a verify mode), small pools on Vercel, clear messages for a missing or malformed URL |
| Uploads ([`uploads.test.ts`](../tests/unit/uploads.test.ts)) | 8 | One file per request, files over the limit refused before sending, server wording for single and mixed results, stop when the session ends, lost connections reported per file, at most ten files; IP hashing with `IP_HASH_SECRET` or a key derived from the database URL |
| Validation ([`validation.test.ts`](../tests/unit/validation.test.ts)) | 17 | Slugs, SKUs, draft versus publish requirements, inquiries, links, social links, passwords, section content |

## Accessibility

The [accessibility test](../tests/e2e/20-accessibility.spec.ts) runs axe-core 4.14 with the rule sets `wcag2a`,
`wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22a` and `wcag22aa` on **104 pages and page states**: all 76 URLs of the
sitemap (English and Thai), the site search in both languages, the 404 page, the contact form showing its
validation errors, the open mobile menu at phone width, 21 admin screens, the open media picker and the sign-in
page. The final run found **0 violations** (`test-results/a11y-report.json`).

The checks found **107 problems** in the first full run; all were fixed in the application, not by switching rules
off:

- The logo link's accessible name did not contain its visible text (WCAG 2.5.3) — the visible wordmark is now part
  of the name.
- Colour contrast below 4.5:1 in small grey texts, the green status badges in the admin (4.44:1) and the file-type
  label in the media library (3.26:1) — colours darkened.
- Description lists with icons placed directly inside `<dl>` — restructured.
- 404 pages without a `<title>` (WCAG 2.4.2) — localized title added.
- Error-summary links smaller than 24 px (WCAG 2.5.8) — enlarged.
- Links inside admin text distinguishable by colour only (WCAG 1.4.1) — always underlined.

Automated rules find only part of all accessibility problems, so these were checked in addition:

- **Headings**: a script read the heading structure of all 72 public pages of the demonstration content — one
  `<h1>` per page and no skipped levels. It found the project list jumping from `<h1>` to `<h3>`; fixed.
- **Alternative text**: all 33 images in the demonstration content have alternative text in English and Thai
  (documents need none). The media library flags images without it.
- **Forms**: every field has a visible label; errors are announced in a summary that links to the fields and are
  attached to each field (`aria-invalid`, `aria-describedby`) — checked in TEST 07.
- **Language**: Thai pages declare `lang="th"` (checked for every URL by the SEO crawl).
- **Motion**: smooth scrolling and transitions are switched off when the visitor's system asks for reduced motion.
- **Smallest text**: no text below 11 px (the decorative "INDUSTRIAL SYSTEMS" line of the logo, which is hidden from
  assistive technology and part of the logotype, is the only exception).

Not done: tests with screen readers or with users with disabilities.

## Responsive layout and visual review

The responsive test saves full-page screenshots of every page and admin screen at the four sizes in
`test-results/screens/<size>/`. They were reviewed together with screenshots at 1024 and 1280 px. Problems found
and fixed during the review (in addition to the accessibility fixes above):

| Found | Fix |
| --- | --- |
| Catalogue category tabs and several admin tables made phone pages scroll sideways (visually hidden texts inside scroll areas, grids sized by their content) | Scroll areas contain their content; admin grids use shrinkable columns |
| Admin dashboard 496 px wide on a 390 px phone with long test data | Long words wrap; grid columns can shrink |
| Header tagline 10.4 px; small labels on cards 10.6–10.9 px | 11 px (no text is smaller) |
| Key figure "24,000 m²" broke onto two lines (desktop and phone) | Smaller figure size on desktop; units typed after a figure are set smaller |
| Footer link columns broke labels onto two lines, Thai words split in the middle | Columns size to their longest label from 1024 px |
| Thai company name split inside a word (contact card, copyright line) | Names wrap only between words |
| Department select 4 px shorter than the inputs beside it | Same box and arrow style as the inputs |
| Department cards: contact lines at different heights when a card has no phone number | Cards share row lines (CSS subgrid) |
| Consent text named the privacy notice and then repeated it as a separate link | The link sits in the sentence |
| Pre-filled product inquiry subject read "AX-CP-0810 AX-CP PLC Control Panel" | "AX-CP PLC Control Panel (AX-CP-0810)" |
| Project cards used the external-link arrow for internal links | Same arrow as other internal links |
| "Terms of Use" and "Terms of use" on the same page | "Terms of use" everywhere |
| Product editor: four narrow specification fields per row cut off values | Two columns: labels, then values |
| Screenshots showed dark boxes where lazy images had not loaded yet | The test scrolls through each page before the screenshot |

## SEO

The crawl requested all **76 URLs** in the sitemap — 38 pages in English and Thai: the 36 pages of the
demonstration content and two products published by the tests — and checked status codes, headings, language,
titles, descriptions, canonical and `hreflang` links, Open Graph, JSON-LD, the `noindex` rules and the 404 page.
The final run found **0 problems** (`test-results/seo-report.json`); the full list of checks is in the
[SEO report](07-seo-report.md).

Found and fixed during testing: 404 pages had no title; page 2 and later of listings pointed their canonical URL
at page 1 while being indexable (now self-canonical with the page number in the title); `robots.txt` named the
sitemap with the address used at build time instead of `SITE_URL` at run time.

## Performance

Measured by the [performance test](../tests/e2e/22-seo-performance.spec.ts) with a cold browser cache against the
local production server (no network latency, so real visitors will see higher times):

| Page | Largest Contentful Paint | Cumulative Layout Shift | JavaScript | Requests |
| --- | --- | --- | --- | --- |
| `/en` | 108 ms | 0 | 153 KB | 34 |
| `/th` | 168 ms | 0.006 | 153 KB | 38 |
| `/en/products` | 176 ms | 0 | 153 KB | 47 |
| Product page | 152 ms | 0 | 153 KB | 39 |
| `/en/manufacturing` | 80 ms | 0 | 153 KB | 33 |
| `/en/news` | 116 ms | 0 | 153 KB | 40 |
| `/en/contact` | 92 ms | 0 | 153 KB | 29 |

Budgets enforced by the test: Largest Contentful Paint under 2.5 s, Cumulative Layout Shift under 0.1, JavaScript
under 350 KB (compressed).

## Review passes

Three review passes were made after the tests were green, each with fixes and a new full test run:

1. **Design** — screenshots of the public pages in English and Thai at 390, 768, 1024, 1280, 1366 and 1920 px and of
   the admin screens; findings and fixes in the table under *Responsive layout and visual review*.
2. **Functionality** — the workflows of the [admin guide](04-admin-guide.md) were walked through: publishing rules,
   previews, menus, media, inquiries, users and settings. Two workflows that the tests did not yet cover (account
   deactivation, deleting media) were added as end-to-end tests. Changing the URL slug of a published item now
   warns that the old address will stop working (redirects are not part of the system — see
   [Known limitations](09-known-limitations.md)).
3. **Engineering** — every admin Server Action was checked to run its permission check before reading or writing
   (all do, through one helper; sign-in and sign-out are the only exceptions); route handlers are public by design
   (media files, language redirect); no debug output, `any` types or unexplained lint exceptions remain; the
   security measures were compared with the OWASP Top 10 ([Security](08-security.md)).

## Defects found by testing and fixed

| Found by | Defect | Fix |
| --- | --- | --- |
| Browser review | Product counts per category were wrong (subquery not tied to the category) | Correct correlated count |
| Browser review | Mobile menu panel invisible: the header's `backdrop-filter` made the fixed panel relative to the header | Header no longer creates a containing block for the panel |
| End-to-end tests | A published CMS page could not be published again from the editor: the button only saved the working copy | Separate *Save changes* and *Publish changes*; pages cannot be archived |
| Production build | Pages that read the query string failed with HTTP 500 in production (dynamic usage during static rendering) | Rendered per request |
| Production build | Type errors in the test runner script | Fixed |
| Security review | The leftmost `X-Forwarded-For` entry (writable by the client) was used for throttling and form limits | Only addresses added by trusted proxies are used (`TRUSTED_PROXY_HOPS`) |
| Accessibility test | 107 WCAG findings | See *Accessibility* |
| Responsive test | Sideways scrolling and too-small text | See *Responsive layout and visual review* |
| SEO test | Missing 404 title, canonical URLs of paginated lists, build-time address in `robots.txt` | See *SEO* |

## Free hosting on Vercel and Supabase

The changes for [free hosting](10-deploy-vercel-supabase.md) were tested in the development container. A real
deployment could not be made from there, because the container cannot reach Supabase's database; the deployment
script ran against an empty local PostgreSQL database that has Supabase's `anon` and `authenticated` roles and its
default grants.

| Check | Result |
| --- | --- |
| `npm run db:deploy` on the empty database | All migrations applied; all 23 tables have row level security and no grants to `anon` or `authenticated`, and no default grants are left; the demonstration content was loaded with its 38 files in the database (1.5 MB; the whole database 11.4 MB); the first administrator was created from `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` |
| The same command a second time | Nothing changed: no second copy of the content, no second administrator |
| `INITIAL_ADMIN_PASSWORD` shorter than 12 characters | The deployment stops (exit code 1) and names the rule; the password is not printed |
| No administrator variables | A warning in the log; the deployment continues |
| `VERCEL_ENV=preview` | The database is left unchanged |
| All end-to-end tests with files in the database and a 4 MB limit | 21 of 21 passed |

## Not covered

- **Other browsers**: tests ran in Chromium only. Firefox and Safari (especially Safari on iOS) should be checked
  by hand before going live.
- **Screen readers** and users with disabilities were not part of the testing.
- **Load and stress testing** and tests over a real network were not done.
- **Email delivery** does not exist in the system (see [Known limitations](09-known-limitations.md)).
- **A real deployment on Vercel and Supabase** (see above). Check the first deployment with the steps in
  [10 — Free hosting](10-deploy-vercel-supabase.md#step-3--check-the-site).
