# 01 — Research & Technology Decision Report

_AURELIX Industrial Systems is a fictional company. This report covers the research done for this demonstration build._

## 1. Workspace inspection (Phase 01)

| Item | Finding |
|---|---|
| Workspace | Empty directory, no existing repository or code |
| Runtime | Node.js 22.23, npm 10.9, pnpm available |
| Database | PostgreSQL 16.15 server binaries installed locally (cluster started, no Docker) |
| Browser automation | Chromium + Playwright 1.63 pre-installed |
| Network | npm registry and PyPI reachable; stock-photo sites, CDNs and the reference websites are **not** reachable from the build container |
| Rendering tools | Blender 5.3 Python module (`bpy`) installable from PyPI → used to render original CGI imagery offline |

Consequences: the stack must run fully locally (self-hosted fonts, local media storage, no third-party CDNs), and all imagery is created in-house (CGI renders) instead of stock photography.

## 2. Reference website study (Phase 02)

Reference sites were reviewed in a real browser (desktop viewport). Strengths noted, **not copied**:

| Site | Strengths worth learning from | What AURELIX does differently |
|---|---|---|
| Schneider Electric | Utility bar (region/language) above a clear primary nav; prominent search; hero with one strong statement + primary/secondary CTA pair | Smaller, calmer hero copy; language switch in the utility row; search sits inside the catalog where users actually need it |
| ABB | Extremely restrained header ("Explore" menu + icons), full-bleed cinematic imagery, confidence through whitespace | AURELIX keeps the restraint but shows the full navigation on desktop — fewer clicks to key pages |
| Bosch Rexroth | Plain-language positioning statement directly under the hero ("Your partner for …"); dense but scannable capability intro | Same idea: a one-paragraph company introduction immediately after the hero |
| Protolabs | Value proposition + direct conversion CTAs; certification line under the hero builds trust quickly | Certifications are shown, but **explicitly labelled as fictional demo data**; no customer logos (would be invented references) |
| Everglades Boats | Cinematic, almost wordless hero; premium feel from large imagery, generous spacing and a single CTA | Translated into an industrial idiom: graphite studio renders, hairline "engineering drawing" grid, monospace annotations |

Patterns adopted for an industrial B2B audience (engineers, buyers, plant managers):
- Product discovery in ≤ 2 clicks: categories in the main nav area, catalog with search + category filter + sort + pagination, spec tables on detail pages.
- Every product page has a direct "Request information" path (inquiry form pre-filled with the product) — no cart, no checkout.
- Trust content (quality, inspection, documentation) is first-class, but demo figures/certifications are visibly marked.

## 3. Technology evaluation (official documentation checked)

| Need | Candidates considered | Decision | Why |
|---|---|---|---|
| Web framework | Next.js 16 (App Router), Remix/React Router 7, Astro + separate API | **Next.js 16.4 + React 19** | One modular monolith for public site, admin and backend (Server Components + Server Actions); built-in metadata/sitemap/robots APIs; image optimisation; on-demand revalidation (`revalidatePath`). Docs read from the installed `next/dist/docs` (v16 breaking changes: `proxy.ts` replaces `middleware.ts`, `images.qualities` required, async `params`). |
| Language | TypeScript | **TypeScript 5.9** | Type safety across DB → server → UI. TS 7 (native port) was just released; 5.9 chosen for proven Next.js compatibility. |
| Database | PostgreSQL, SQLite | **PostgreSQL 16** | Relational integrity (FKs, unique constraints, check constraints), JSONB for controlled page sections, production-grade, available locally. |
| ORM / migrations | Prisma 7/8-rc, Drizzle ORM | **Drizzle ORM 0.45 + drizzle-kit** | SQL-first, no generated client/engine binary, typed queries, plain SQL migration files committed to the repo. Prisma's current "latest" tag is an 8.0 release candidate. |
| Authentication | Auth.js, Better Auth, custom sessions per OWASP / Copenhagen Book | **Server-side database sessions + Argon2id** | Admin-only login (no OAuth, no self-registration). Follows OWASP Password Storage & Session Management cheat sheets: Argon2id (m=19 MiB, t=2, p=1), 256-bit random session tokens stored only as SHA-256 hashes, `HttpOnly`/`SameSite=Lax`/`Secure` cookies, idle + absolute timeouts, revocation on logout/deactivation, DB-backed login throttling. Small, auditable code instead of a large dependency. |
| Authorization | — | **Role checks in the data/action layer** (`ADMIN`, `EDITOR`) | Every Server Action / route handler calls `requireUser(permission)`; `proxy.ts` only does an optimistic redirect (per Next.js auth guide). |
| Validation | Zod, Valibot | **Zod 4.6** | Shared schemas for server-side validation; ≥ 4.6.6 because of advisory GHSA-mrhx-c7xc-m3w5. |
| UI | shadcn/ui, MUI, custom + Tailwind | **Tailwind CSS 4 + small in-house component set** | Original design identity, minimal JS on the public site, no registry download needed. |
| Rich text | Tiptap (WYSIWYG), Markdown | **Markdown with toolbar + live preview** | Safe by construction (rendered with `react-markdown`, raw HTML disabled), portable, light. |
| Media storage | Local disk, S3-compatible | **Local disk (`storage/uploads`) behind a storage module** | Runs in the dev environment with no credentials; files served by a route handler with strict content types. Swapping to S3 later only touches `lib/storage.ts`. |
| Image processing | sharp | **sharp** (decode-validate, strip metadata, size limits) + `next/image` responsive AVIF/WebP | Rejects files that are not real images; responsive `srcset`. |
| Fonts | Google Fonts CDN, self-hosted | **Self-hosted via `@fontsource`** (Archivo variable, IBM Plex Sans Thai, IBM Plex Mono) | No third-party requests, proper Thai glyph support. |
| Testing | Vitest, Playwright | **Vitest** (unit: validation, permissions, slug/rate-limit logic) + **Playwright 1.63** (end-to-end acceptance tests 01–10 against the running app) | Tests exercise the real server and database. |

### SEO references
- Google Search Essentials & "Tell Google about localized versions of your page" (hreflang via `<link rel="alternate">` and sitemap alternates, `x-default`).
- Next.js Metadata API (`generateMetadata`, `alternates.canonical`, `alternates.languages`), `sitemap.ts`, `robots.ts`.

### Security references
- OWASP Password Storage, Authentication, Session Management, File Upload and Input Validation cheat sheets.
- Next.js Server Actions guide (built-in Origin/Host CSRF check, treat actions as public endpoints → always authorise inside).

## 4. Architecture summary

Modular monolith, one Next.js app:

```
Public site  (app/[locale]/…)  ─┐
Admin CMS    (app/admin/…)     ─┼─► Server Actions / Route Handlers ─► lib/auth (sessions, RBAC)
Preview      (app/preview/…)   ─┘                                   ─► lib/data (data access layer, Drizzle)
                                                                    ─► lib/storage (media files)
                                                                    ─► PostgreSQL (single source of truth)
```

The public website never reads hard-coded content: every page, section, product, category, article, project, menu item and setting is read from PostgreSQL, and every admin mutation calls `revalidatePath('/', 'layout')` so cached public pages are regenerated on the next request.
