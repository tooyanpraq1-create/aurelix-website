# 05 — Database

PostgreSQL is the single source of truth for the website and the CMS: the public pages read the same tables the
CMS writes. The schema is defined in TypeScript in [`lib/db/schema.ts`](../lib/db/schema.ts) (Drizzle ORM) and
applied as plain SQL migrations from [`drizzle/`](../drizzle) (`0000_init.sql` creates 22 tables,
`0001_media_files.sql` adds `media_files`).

## Tables

| Area | Table | Purpose and key rules |
| --- | --- | --- |
| Access | `users` | CMS accounts: name, email (unique, stored lower-case, enforced by a check), Argon2id password hash, role `admin`/`editor`, active flag, last sign-in |
| | `sessions` | Server-side sessions. The cookie holds a random token; only its SHA-256 hash is stored. Idle and absolute expiry; deleted on sign-out, deactivation, role or password change |
| | `login_attempts` | Failed/successful sign-ins per email and IP for throttling (5 per account, 20 per address in 15 minutes) |
| | `rate_limits` | Fixed-window counters for the public inquiry form (keyed by a hash of the visitor IP) |
| | `activity_log` | Who did what and when (content changes, publishing, sign-ins). The user reference becomes empty if a user is deleted, the entry stays |
| Settings | `site_settings` | One row (enforced by `check (id = 1)`): company names, contact details, social links, default language, demonstration notice, logo/default share/footer images |
| Media | `media` | Uploaded files: kind `image`/`document`, unique storage key, original and download names, MIME type, size (> 0), image dimensions, alternative text EN/TH |
| | `media_files` | File contents by storage key when `MEDIA_STORAGE=database` (the default on Vercel); empty with disk storage |
| Pages | `pages` | CMS pages by fixed key (`home`, `about`, …) and unique path; title/description and SEO fields EN/TH; status; `published_snapshot` (the live version as JSON) and `has_unpublished_changes` |
| | `page_sections` | The working copy of a page's sections: type, order, visible flag and content (JSON, validated per section type on save) |
| Catalogue | `product_categories` | Name/description EN/TH, unique slug, image, order, status, SEO |
| | `products` | Unique SKU and slug, category (**restrict**: a category with products cannot be deleted), names, summaries, description, applications EN/TH, status, SEO, created/updated by |
| | `product_images` | Ordered images of a product (media deletion is **restricted** while used) |
| | `product_specs` | Ordered specification rows (label/value EN/TH) |
| | `product_documents` | Ordered downloadable documents with titles EN/TH |
| | `product_relations` | Related products (a product cannot relate to itself — check constraint) |
| News | `article_categories` | News categories with unique slug and order |
| | `articles` | Unique slug, category (set to none if the category is deleted), title, excerpt, Markdown body EN/TH, featured image, publication date, status, SEO |
| Projects | `projects` | Unique slug, title, summary, details, body EN/TH, cover image, year, order, status, SEO |
| | `project_images` | Ordered project images |
| Menus | `navigation_items` | Header and footer menus: label EN/TH, internal or external link, new-tab and visible flags, order, optional parent (one level of sub-items) |
| Inquiries | `inquiries` | Contact and product inquiries: contact details, department, subject, message, product reference, language, consent, status `new`/`read`/`closed`, read and closed times, hashed IP, page it was sent from |
| | `inquiry_notes` | Internal notes by CMS users (deleted with the inquiry) |

Shared enums: `content_status` (`draft`, `published`, `unpublished`, `archived`), `user_role`, `media_kind`,
`inquiry_status`, `inquiry_type`, `nav_menu`, `link_type`, `locale` (`en`, `th`).

All timestamps are `timestamptz` (stored in UTC, shown in the CMS in Thailand time, GMT+7).

## Publication rules in the data

- Only rows with `status = 'published'` are read by the public website. A product is visible only if its category
  is published as well. Drafts, unpublished and archived items are available to signed-in users through the
  preview routes only.
- CMS pages keep two versions: the editable sections in `page_sections` and the live version in
  `pages.published_snapshot`. Publishing copies the working copy into the snapshot in one transaction; the website
  renders only the snapshot.
- Saving a product, article or project replaces its images, specifications, documents and relations in one
  transaction, so a page never shows half of an edit.

## Integrity

Every relation is a foreign key with an explicit rule: `cascade` for parts that belong to their parent (sections,
specs, notes, sessions), `restrict` where deleting would break visible content (a category with products, an image
still used by a product or project), and `set null` for optional references (featured images, “updated by”). Unique
indexes protect slugs, SKUs, emails, storage keys and page paths; the CMS turns their violations into readable field
messages. Indexes support the public queries (status + order/date) and the admin lists.

## Migrations

- Apply: `npm run db:migrate` (idempotent; records applied migrations in the `drizzle` schema). On Supabase it also
  closes all tables to the public Data API (revokes the `anon`/`authenticated` grants and enables row level
  security), see [Security](08-security.md#database-connection-and-supabase).
- Deployments: `npm run db:deploy` migrates, loads the demonstration content into an empty database and creates the
  first administrator from `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` if there is no user (used by Vercel).
- Change the schema: edit `lib/db/schema.ts`, run `npm run db:generate`, review the generated SQL in `drizzle/`,
  commit it, and apply it with `db:migrate` on each environment.
- Reset (development only): `npm run db:reset -- --yes` drops all tables and uploaded files, re-applies the
  migrations and clears the cache of rendered pages.
- Changes made outside the CMS (a restored backup, SQL statements) are not seen by the page cache: run
  `npm run cache:clear` and restart the application afterwards.

## Sample content

`npm run db:seed` loads the demonstration content (scripts in `scripts/seed-content/`): 33 images, site settings,
4 product categories, 12 products (one draft), 3 news categories, 7 articles, 4 projects, 11 pages and the menus.
It refuses to run on a database that already has content (`--force` replaces content and media, `--if-empty` does
nothing when content exists). If loading fails half-way, the part already loaded is removed again. All of it is
fictional and marked as demonstration content on the website.
