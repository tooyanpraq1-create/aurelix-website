# 10 — Free hosting on Vercel and Supabase

This guide puts the website and CMS online without a server of your own: **Vercel** runs the Next.js
application (Hobby plan) and **Supabase** provides the PostgreSQL database (Free plan). Both are free within
their limits (see [Limits of the free plans](#limits-of-the-free-plans)); neither asks for a card for these plans.

The repository is prepared for this setup. Nothing has to be changed in the code; you only connect the two
services and set three environment variables.

## How it works

| Concern | On a server of your own ([03](03-installation.md)) | On Vercel + Supabase |
| --- | --- | --- |
| Application | `next start` behind nginx/Caddy | Vercel Functions in Singapore (`sin1`, set in `vercel.json`) |
| Database | PostgreSQL on the server | Supabase PostgreSQL (Singapore), reached through its connection pooler |
| Uploaded files | Disk (`UPLOAD_DIR`) | The database, table `media_files` (`MEDIA_STORAGE=database`, automatic on Vercel) |
| Upload size | Images 10 MB, documents 20 MB | 4 MB per file (Vercel accepts at most 4.5 MB per request) |
| Migrations, demo content, first administrator | `npm run db:migrate`, `db:seed`, `admin:create` by hand | Automatic during every production deployment (`npm run vercel-build`) |
| HTTPS, secure cookies, public address | `COOKIE_SECURE`, `SITE_URL` | Automatic: HTTPS-only cookies and the project's `*.vercel.app` domain |

The build command (`vercel.json` → `npm run vercel-build`) first runs `npm run db:deploy`
([`scripts/deploy-prepare.ts`](../scripts/deploy-prepare.ts)) and then `next build`. `db:deploy`:

1. applies pending migrations;
2. closes the tables to Supabase's public Data API (see [Security](#security));
3. loads the demonstration content if the database has no content yet;
4. creates the first administrator from `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` if there is no user yet.

Every step is safe to repeat; later deployments only apply new migrations. Preview deployments (other branches)
share the production database and therefore never change it.

## Step 1 — Supabase: database connection string

1. Create a project at [supabase.com](https://supabase.com/dashboard) (Free plan). Choose the region
   **Southeast Asia (Singapore)** so it is next to the application, and keep the database password.
2. Open the project, click **Connect** (top of the page) and choose **Transaction pooler**
   (host `aws-…pooler.supabase.com`, port **6543**). Vercel can only reach Supabase through the pooler; the
   direct connection uses IPv6, which Vercel does not support.
3. Copy the URI and replace `[YOUR-PASSWORD]` with the database password. If you no longer have it, set a new one
   in the project's database settings (**Reset database password**).

The result looks like
`postgresql://postgres.<project-ref>:<password>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`.
Treat it like a password: it gives full access to the database.

## Step 2 — Vercel: import the repository

1. Sign in at [vercel.com](https://vercel.com/signup) with GitHub (Hobby plan) and allow Vercel to read the
   repository `aurelix-website`.
2. **Add New… → Project** → import `aurelix-website`. Vercel detects Next.js; leave the build settings as they
   are (`vercel.json` sets the build command and the region).
3. Open **Environment Variables** and add:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | the connection string from step 1 |
   | `INITIAL_ADMIN_EMAIL` | the e-mail address you will sign in with |
   | `INITIAL_ADMIN_PASSWORD` | a password of at least 12 characters (not used anywhere else) |

   Optional: `INITIAL_ADMIN_NAME` (default "Administrator"), `IP_HASH_SECRET` (a long random string; without it a
   key derived from `DATABASE_URL` is used), `SITE_URL` once you use your own domain.
4. Click **Deploy**. The first build takes a few minutes: it creates the tables, loads the demonstration content and
   images, creates the administrator and builds the site. The log shows each step.

## Step 3 — Check the site

1. Open the address Vercel shows (`https://<project>.vercel.app`). The demonstration website appears in English;
   the language switch leads to Thai.
2. Sign in at `/admin` with the e-mail address and password from step 2.
3. In Vercel, delete `INITIAL_ADMIN_PASSWORD` (**Settings → Environment Variables**). It is only used while the
   database has no user, so later deployments never need it. Further users are created in the CMS (*Users*).

Every push to the `main` branch deploys again automatically.

## Own domain

Add the domain under **Settings → Domains** in Vercel and follow the DNS instructions. Then set
`SITE_URL=https://www.your-domain.com` (no trailing slash) and deploy again, so canonical links, the sitemap and
Open Graph use the new address.

## Security

- **Supabase Data API.** Supabase publishes the `public` schema through a REST and GraphQL API and by default
  grants new tables to its `anon` and `authenticated` roles. The application does not use that API, so `db:migrate`
  and `db:deploy` revoke those grants, remove the default grants for future tables and enable row level security
  on every table (without policies the API sees nothing). The application connects as the table owner and is not
  affected. Supabase's *Security Advisor* should show no "RLS disabled" warnings.
- **Encrypted database connection.** Connections to any host other than `localhost` always use TLS. The
  certificate is not verified by default (libpq's `sslmode=require`), because Supabase signs it with its own CA.
  For full verification download the CA certificate (database settings → **SSL Configuration**), put its
  content into `DATABASE_SSL_CA` and add `?sslmode=verify-full` to `DATABASE_URL`. Optionally switch on
  *Enforce SSL on incoming connections* in the same place.
- **Cookies and HTTPS.** On Vercel the session cookie is `Secure`, and `Strict-Transport-Security` and
  `upgrade-insecure-requests` are sent, without setting `COOKIE_SECURE`.
- **Visitor IP addresses.** Vercel replaces `X-Forwarded-For` with the visitor's address, so rate limits and the
  activity log see the real address without further settings.
- **Secrets.** `DATABASE_URL` and the administrator password exist only in Vercel's environment variables, never in
  the repository. Remove `INITIAL_ADMIN_PASSWORD` after the first sign-in.

## Limits of the free plans

| Limit | Effect on this site |
| --- | --- |
| Supabase pauses a Free project after about a week with little database activity | A daily cron job (`vercel.json` → `/api/health`, about 03:00 UTC) runs a few small queries to keep the project active. If it is paused anyway, open the Supabase dashboard and click **Resume project**; the data is kept. |
| Supabase database: 500 MB | Uploaded files are stored in the database. The demonstration content uses about 12 MB, so roughly 480 MB remain for content and files (for example ~400 images of 1 MB). Supabase shows the database size on the project's usage page. |
| Supabase egress: limited monthly transfer | Uploaded files are served with long cache times, so Vercel's CDN keeps them and the database is read about once per file and location. |
| Vercel: 4.5 MB per request | Uploads are limited to 4 MB per file (the CMS says so and checks before sending). Larger images must be made smaller first. |
| Vercel Hobby: personal, non-commercial use | Fine for a demonstration. A company website in commercial use needs Vercel Pro (or a server of your own, see [03](03-installation.md)). |
| Vercel cron on Hobby: once a day, ±1 hour | Only used for the keep-alive above. |
| No backup download on Supabase Free | The Free plan offers no backup download. Export important content yourself (for example with `pg_dump` and the connection string), or move to a paid plan. |

## Troubleshooting

| Symptom (Vercel build log or site) | Cause and fix |
| --- | --- |
| `DATABASE_URL is not set` | The variable is missing or was added only for *Preview*. Add it for *Production* and redeploy. |
| `password authentication failed` | The password in `DATABASE_URL` is wrong, or `[YOUR-PASSWORD]` was not replaced. Reset it in Supabase and update the variable. |
| `ENOTFOUND` / `ENETUNREACH` with `db.<ref>.supabase.co` | The direct connection string was used. Use the **Transaction pooler** URI (port 6543). |
| `The first administrator could not be created: …` | `INITIAL_ADMIN_EMAIL` or `INITIAL_ADMIN_PASSWORD` does not meet the rules named in the message (valid address, at least 12 characters). Fix it and redeploy. |
| Build succeeds but `/admin/login` rejects the password | An administrator already existed (for example from an earlier deployment), so the variables were ignored. Reset the password from a computer with the repository: `DATABASE_URL='…' npm run admin:create -- --email … --reset-password`. |
| The site shows an error after a quiet week | The Supabase project was paused. Resume it in the Supabase dashboard. |
| "Images must be 4 MB or smaller." | Vercel's request limit. Reduce the image (for example export it at 2400 px width) and upload again. |
