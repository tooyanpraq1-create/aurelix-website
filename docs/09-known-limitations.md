# 09 — Known limitations

What the delivered system does not do, where it makes simplifying assumptions, and what has to be decided or
replaced before it is used for a real company. Items marked **before going live** need action.

## Content

- **All content is fictional demonstration content** (**before going live**). Company facts, figures, addresses,
  certifications, customers, projects, news and product data were written for the demo. The website shows a
  demonstration notice on every page; switch it off in *Site settings* only after every sample text has been
  replaced.
- **Images are computer-generated renderings** (Blender, `scripts/render/render.py`), not photographs of real
  products, factories or people. Replace them with real photography.
- **Privacy notice and terms are sample texts** (**before going live**). They must be reviewed by a lawyer for the
  real company (for example under Thailand's PDPA) before publication.
- **Product data has no prices or availability** by design (no online sales). The `Product` structured data
  therefore contains no offers or ratings, and search engines will not show price or star rich results.

## Scope (by design)

Not built, as agreed: online shop, cart, payments, orders, inventory, ERP, accounting, CRM, quotations, HR,
customer or supplier portals, marketing automation, chat, business intelligence and microservices. The CMS has no
menu items or placeholders for these.

## CMS

- **The admin interface is in English.** All visitor-facing content has English and Thai fields. Adding a third
  language requires code changes (language list, dictionaries and database columns).
- **No version history.** Pages have a private working copy and a live version (with *Discard unpublished
  changes*); products, categories, projects and news are edited directly once published. Earlier versions cannot be
  restored from the CMS — use database backups.
- **No edit locking.** If two people edit the same item at the same time, the later save wins.
- **No scheduled publishing** (publish or unpublish at a future date).
- **No redirects when an address changes.** Changing the URL slug of a published product, category, project or
  article moves it to a new address; the old one returns *Page not found* (the editor shows a warning). Redirects
  for moved or deleted pages would have to be set up at the reverse proxy.
- **No email notifications.** New inquiries appear in the CMS inbox, with a counter next to *Inquiries* in the menu,
  but no email is sent, because no mail server was in scope. Check the inbox regularly, or add an SMTP integration.
- **No automatic retention period for inquiries.** Administrators delete inquiries manually (for example on a
  deletion request). Decide a retention policy for the real company.
- **Search** uses PostgreSQL text matching on names, summaries and texts (English and Thai). It has no ranking by
  relevance, no typo tolerance and no word stemming; Thai words are matched as written.

## Accounts and security

- **No two-factor authentication, single sign-on or self-service password reset by email.** Administrators set new
  passwords for users; the server command `admin:create --reset-password` is the fallback.
- **`'unsafe-inline'` in the Content Security Policy** for scripts and styles. Next.js needs inline bootstrap
  scripts in cached pages; a nonce-based policy would make every public page uncacheable. XSS protection relies on
  React's escaping, Markdown without HTML and the link allow-list ([Security](08-security.md)).
- **Uploaded files are public by address.** Every file in the media library can be downloaded by anyone who has its
  (random, unguessable) address, whether or not it is used on a published page. Do not upload confidential files.
- **A reverse proxy is required in production** for HTTPS and for correct visitor addresses
  (`TRUSTED_PROXY_HOPS`). Without one, sign-in throttling and form limits can be bypassed with a forged
  `X-Forwarded-For` header.
- **No monitoring or alerting** is included. Errors are written to the process output; connect it to the hosting
  provider's logging.

## Operations and scale

- **One application instance per database (self-hosted).** Published pages are cached in the instance's memory and
  in `.next/server/route-cache`, and the CMS refreshes that cache on every change. Several instances behind a load
  balancer would not refresh each other's caches; that would need a shared Next.js cache handler (for example
  Redis), which is not included. On Vercel the platform's shared page cache is used and a change in the CMS
  refreshes it everywhere.
- **Changes made to the database outside the CMS** (restoring a backup, SQL edits, `db:reset`, `db:seed`) are not
  seen by the cache. `db:reset` and `db:seed` clear it automatically; after a restore or a manual SQL change run
  `npm run cache:clear` and restart the application.
- **Uploaded files are stored on the server's disk** (`UPLOAD_DIR`) or, on Vercel, in the database
  (`MEDIA_STORAGE=database`), not in object storage. They must be backed up together with the database. Files are
  read into memory when served (largest file 20 MB) and the media route does not support partial (range)
  requests; video is not supported. Switching `MEDIA_STORAGE` does not move files that are already stored.
- **Deleted files may stay in a CDN cache.** File addresses are cached for a long time (they change whenever a file
  is replaced). Behind a CDN such as Vercel's, a deleted file can remain downloadable at its old, unguessable
  address until the cache expires.
- **Image optimisation runs in the application process.** The first request for a new image size is slower; the
  results are cached in `.next/cache/images`.
- `npm audit` reports 4 moderate advisories in `drizzle-kit`'s bundled `esbuild` (development tool only; the
  affected development server is never started). Runtime dependencies have no known vulnerabilities as of
  2 December 2026.

## Free hosting on Vercel and Supabase

These apply only to the setup in [10 — Free hosting on Vercel and Supabase](10-deploy-vercel-supabase.md):

- **Uploads are limited to 4 MB per file**, because Vercel accepts at most 4.5 MB per request. Larger photos have to
  be made smaller before uploading.
- **Supabase pauses Free projects after about a week with little database activity.** A daily cron job keeps the
  database active; if the project is paused anyway, it is resumed in the Supabase dashboard (the data is kept).
- **500 MB database on Supabase Free**, shared by content and uploaded files (the demonstration uses about 12 MB).
- **Vercel Hobby is for personal, non-commercial use.** A company website in commercial use needs a paid plan or a
  server of its own.
- **No backup download on Supabase Free.** Export important content regularly (for example with `pg_dump`).
- **Preview deployments share the production database.** They never change its structure, but anything done in the
  CMS of a preview deployment changes the live content.

## Testing

- **Browsers**: the automated tests run in Chromium (desktop and phone sizes). Firefox and Safari were not tested
  automatically; the pages use standard HTML and CSS without browser-specific features, but a manual check in
  Safari on iOS and in Firefox is recommended before going live.
- **Accessibility**: automated WCAG 2.2 A/AA checks with axe-core and scripted keyboard checks. No test with real
  screen reader users or a full manual WCAG audit was carried out; automated tools find only part of all issues.
- **Performance** was measured on the development machine against a local production server without network
  throttling or a CDN. Real-world loading times depend on the server, network and the replacement images.
- **Load testing** was not done. The design (cached public pages, indexed queries) suits a corporate website's
  traffic; measure before expecting heavy traffic.
