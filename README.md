# AURELIX Industrial Systems — corporate website and CMS

> **Demonstration project.** AURELIX Industrial Systems is a fictional manufacturer. Every name, address,
> figure, certificate, customer and project on the website is sample content written for this demo and must
> not be read as fact. The website says so in a notice at the top of every page (it can be switched off in
> *Site settings* once real content is in place).

A bilingual (English / Thai) corporate website for an industrial manufacturer, with a content management
system at `/admin` that edits the same PostgreSQL database the website reads. There is no separate copy of
the content: what an editor publishes is what visitors get on their next request.

**Website** — home, product catalogue (categories, product pages with specifications, documents and an
inquiry form), manufacturing, industries, projects, quality, about, news, contact, site search, privacy
notice and terms.

**Admin (CMS)** — dashboard, homepage and page sections with private preview, products, categories,
projects, news and news categories, media library, header and footer menus, SEO overview, inquiry inbox,
site settings, users, activity log, and *My account*. Two roles: **Administrator** (everything) and
**Editor** (content, media, menus, inquiries — not users or site settings). Permissions are checked on the
server for every page and action.

Out of scope by design: online shop, cart, payments, orders, inventory, ERP, CRM, quotations, customer
portals, marketing automation and chat.

## Quick start (local)

Requirements: **Node.js 20.9 or newer** (developed on 22) and **PostgreSQL 14 or newer** (developed on 16).

```bash
npm ci
cp .env.example .env          # set DATABASE_URL, SITE_URL and IP_HASH_SECRET
npm run db:migrate            # create the tables
npm run db:seed               # optional: load the demonstration content and images
npm run admin:create -- --email you@example.com --name "Your Name"   # asks for a password
npm run dev                   # http://localhost:3000 — the CMS is at /admin
```

There are no default accounts and no self-registration. `admin:create` creates the first administrator; further
users are added in the CMS under *Users*. For production, read [docs/03-installation.md](docs/03-installation.md):
the site must run behind an HTTPS reverse proxy with `COOKIE_SECURE=true`.

**Free hosting:** the repository deploys to **Vercel** (Hobby) with a **Supabase** database (Free) without code
changes — set `DATABASE_URL`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` and deploy. Step by step:
[docs/10-deploy-vercel-supabase.md](docs/10-deploy-vercel-supabase.md).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` / `npm start` | Production build / start the production server |
| `npm run db:migrate` | Apply database migrations (safe to run on every deploy) |
| `npm run db:seed` | Load the demonstration content into an **empty** database (`-- --if-empty` skips quietly when there is content) |
| `npm run db:deploy` | Migrate, load the demo content into an empty database and create the first administrator from `INITIAL_ADMIN_*` (run by `vercel-build`) |
| `npm run db:reset -- --yes` | Delete all content and uploaded files and recreate the tables (development only) |
| `npm run db:generate` | Create a new migration after changing `lib/db/schema.ts` |
| `npm run admin:create -- --email … --name … [--role admin\|editor]` | Create a user from the command line |
| `npm run admin:create -- --email … --reset-password` | Set a new password for an existing user |
| `npm run cache:clear` | Clear the cache of rendered pages (after restoring a backup or editing the database directly; then restart) |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint checks |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end tests against a production build and a separate `*_test` database (Playwright) |

## Documentation

| Document | Contents |
| --- | --- |
| [01 Research and technology](docs/01-research-and-technology.md) | Research notes and the reasons for the technology choices |
| [02 Plan](docs/02-plan.md) | Site map, content model, roles and the build plan |
| [03 Installation and configuration](docs/03-installation.md) | Server requirements, environment variables, first administrator, deployment, backups, upgrades |
| [04 Admin guide](docs/04-admin-guide.md) | How editors and administrators use the CMS |
| [05 Database](docs/05-database.md) | Tables, relations, statuses and migrations |
| [06 Testing report](docs/06-testing-report.md) | What was tested and the actual results |
| [07 SEO report](docs/07-seo-report.md) | Technical SEO, structured data and the SEO overview in the CMS |
| [08 Security](docs/08-security.md) | Authentication, permissions and the other protections |
| [09 Known limitations](docs/09-known-limitations.md) | What is not included or has to be decided before going live |
| [10 Free hosting on Vercel and Supabase](docs/10-deploy-vercel-supabase.md) | Putting the site online without a server: setup, security, limits of the free plans |

## Technology

Next.js 16 (App Router, React Server Components and Server Actions) · React 19 · TypeScript · PostgreSQL with
Drizzle ORM · Zod validation · Argon2id password hashing · sharp image processing · Tailwind CSS 4 · self-hosted
fonts (Archivo, IBM Plex Sans Thai, IBM Plex Mono) · Vitest and Playwright with axe-core.

## Project layout

```
app/[locale]/        public website (en, th): pages, product/news/project detail, previews
app/admin/           CMS: sign-in and the admin panel
app/media/           serves uploaded files
app/api/health/      health check (also the daily keep-alive on Vercel)
components/site/     website components and page sections
components/admin/    CMS components and editors
lib/actions/         Server Actions (all writes; each checks the session and the role)
lib/data/            database reads for the website and the CMS
lib/db/              schema and database connection
lib/auth/            sessions, passwords, sign-in throttling, permissions
lib/seo/             metadata, sitemap and structured data helpers
drizzle/             SQL migrations
scripts/             migrate, seed, deploy-prepare, reset, create-admin, e2e runner
vercel.json          Vercel build command, region (Singapore) and daily cron job
tests/unit/          unit tests            tests/e2e/   end-to-end, accessibility, responsive, SEO tests
docs/                documentation
```
