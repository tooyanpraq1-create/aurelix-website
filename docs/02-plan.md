# 02 — Plan: sitemap, features, journeys, data model, architecture, UI

## 1. Public sitemap (every URL exists in `en` and `th`)

```
/{locale}                         Home
/{locale}/about                   About us
/{locale}/manufacturing           Manufacturing
/{locale}/products                Product catalog (search · category filter · sort · pagination)
/{locale}/products/category/{slug}  Category landing
/{locale}/products/{slug}         Product detail (gallery · specs · applications · documents · related · inquiry)
/{locale}/industries              Industries & solutions
/{locale}/quality                 Quality
/{locale}/projects                Project gallery
/{locale}/projects/{slug}         Project detail (industry · challenge · solution)
/{locale}/news                    News listing (+ ?category=)
/{locale}/news/{slug}             Article detail (+ related articles)
/{locale}/contact                 Contact (departments · company info · inquiry form)
/{locale}/search?q=               Site search (products, articles, projects)
/{locale}/privacy  /{locale}/terms
404 + error pages
/sitemap.xml  /robots.txt
```
Private: `/admin/**` (CMS), `/preview/**` (authenticated draft preview), `/api/**`.

## 2. Feature specification (scope-locked)

Public: all pages above, TH/EN switch that keeps the current page, localized metadata + hreflang, breadcrumbs, product & general inquiry forms (server-validated, rate-limited, stored in DB).

Admin modules (and nothing else): Dashboard · Pages (incl. Homepage) · Products · Categories · Projects · News articles · News categories · Media library · Navigation · Inquiries · Site settings (admin) · Users (admin) · My account.

Explicitly **not** built: cart, payments, orders, inventory, ERP, CRM pipeline, quotations, portals, chatbot, analytics dashboards, integrations.

## 3. Key user journeys
1. **Buyer**: Home → Products (filter "Industrial Control Panels", sort A–Z) → product detail → reads specs/downloads datasheet → "Request information" (form pre-filled with SKU) → success message.
2. **Engineer (Thai)**: switches to ไทย → Manufacturing → Quality → Contact (engineering department) → submits inquiry.
3. **Editor**: logs in → edits homepage hero (text + new image from media library) → Preview → Publish → sees change live.
4. **Editor**: creates product (draft) → uploads image, adds specs → saves draft (not public) → publishes → appears in catalog.
5. **Admin**: reviews new inquiries → marks read → adds internal note → closes.
6. **Admin**: creates editor account; editor cannot open Users/Settings (server-enforced 403).

## 4. Permissions matrix

| Module | ADMIN | EDITOR |
|---|---|---|
| Dashboard, Pages, Homepage, Products, Categories, Projects, News, Media, Navigation | ✔ | ✔ |
| Inquiries (view, status, notes) | ✔ | ✔ |
| Site settings | ✔ | ✘ |
| Users & roles | ✔ | ✘ |
| Own password | ✔ | ✔ |

## 5. Database model (PostgreSQL, Drizzle migrations)

```
users ─┬─< sessions                    login_attempts, rate_limits (security)
       └─< activity_log (recent changes)
media ─┬─< product_images >─ products ─< product_specs
       ├─< product_documents >─┘   products >─< product_relations (self M:N)
       ├── product_categories.image_media_id      products >── product_categories
       ├── articles.featured_image_id             articles >── article_categories
       ├── projects.cover_image_id ─< project_images
       ├── site_settings.logo / default OG image
       └── page_sections.content (JSONB imageId references)
pages ─< page_sections (controlled types, sort, visible, JSONB content)
navigation_items (menu header|footer, self parent_id → 2 levels)
inquiries ─< inquiry_notes ; inquiries >── products (optional)
```
All tables have `created_at`/`updated_at`; slugs and SKUs are unique; FKs use RESTRICT/SET NULL/CASCADE deliberately; indexes on status, foreign keys and sort columns.

**Publishing**: `status ∈ {draft, published, unpublished, archived}` on pages, products, categories, articles, projects. Pages additionally keep a `published_snapshot` so edits can be saved as draft and previewed without changing the live page until **Publish**. Products/articles/projects/categories publish immediately on save when their status is `published` (acceptance test 03).

## 6. Technical architecture
See `01-research-and-technology.md` §4. Folder layout:

```
app/(root)            "/" → redirect to default language
app/[locale]          public website (root layout with <html lang>)
app/admin             CMS (separate root layout, noindex)
app/preview           authenticated previews of drafts
app/media/[...key]    media file delivery (route handler)
app/sitemap.ts, robots.ts
components/site       public UI      components/admin  CMS UI      components/ui  shared primitives
lib/db                schema, client  lib/auth  sessions, passwords, RBAC
lib/data              data access (public + admin)   lib/actions  Server Actions
lib/validation        Zod schemas      lib/i18n  UI dictionaries   lib/seo  metadata helpers
scripts               migrate, seed, create-admin, reset
drizzle/              SQL migrations   storage/uploads  media files (git-ignored)
tests/                unit (Vitest) + e2e (Playwright)
```

## 7. UI/UX plan
- **Identity**: "Precision grid" — graphite surfaces, titanium hairlines, a single electric-blue accent, expanded grotesque headings (Archivo), monospace technical annotations (IBM Plex Mono), IBM Plex Sans Thai for Thai.
- **Layout**: 12-column grid, max width 1320px, 16px gutters on mobile, section rhythm 96/64px.
- **Header**: utility row (language, contact) + main nav from DB + "Contact" CTA; mobile drawer with full menu.
- **Components**: buttons (primary/secondary/ghost), breadcrumb, section header with index number, product card, spec table, category tile, news card, project card, form fields with inline errors, empty states, status toasts.
- **Admin**: sidebar navigation, list tables with search/filter/status chips, edit forms with sticky action bar (Save draft · Preview · Publish · Unpublish · Archive), media picker modal, clear success/error feedback.
