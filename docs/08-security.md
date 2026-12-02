# 08 — Security

How the website and the CMS protect accounts, content and visitor data, what was tested, and what the operator
still has to do. The checks in [TEST 09](../tests/e2e/09-security.spec.ts) run against the production build; their
results are in the [testing report](06-testing-report.md).

## What is protected, and against whom

| Asset | Threat considered |
| --- | --- |
| CMS accounts | Password guessing and credential stuffing, stolen session cookies, an editor trying to gain administrator rights |
| Published content | Changes by anyone who is not signed in, cross-site request forgery, injected scripts in content |
| Drafts and previews | Visitors and search engines reading unpublished content |
| Inquiries (personal data) | Disclosure to visitors, spam and flooding of the form |
| The server | Malicious uploads, path traversal, oversized requests |

## Authentication

- **No self-registration and no default account.** The first administrator is created on the server with
  `npm run admin:create` (password typed with hidden input or passed through the environment). Further users are
  created by an administrator under *Users*. No password exists in the source code; the end-to-end tests generate
  random one-time passwords for each run.
- **Passwords**: at least 12 and at most 128 characters, not a single repeated character. Stored as **Argon2id**
  hashes (19 MiB memory, 2 iterations, parallelism 1 — the OWASP Password Storage Cheat Sheet minimum).
- **Sign-in errors are generic** ("The email or password is incorrect.") and an unknown email address is checked
  against a dummy hash, so responses do not reveal which addresses have accounts.
- **Throttling**: after 5 failed attempts for one account, or 20 from one network address, within 15 minutes,
  sign-in is refused for the rest of the window. The counters are stored in PostgreSQL, so a restart does not reset
  them.
- **Sessions**: the cookie `aurelix_session` holds a random 256-bit token; the database stores only its SHA-256
  hash, so a database leak does not expose usable sessions. The cookie is `HttpOnly`, `SameSite=Lax`, scoped to
  `/`, and `Secure` when `COOKIE_SECURE=true`. A session ends after 2 hours without activity and after 12 hours at
  the latest. Signing out, deactivating a user, and changing a user's role or password delete their sessions on the
  server immediately (when you change your own password, only the session you are using stays signed in).
- **Redirect after sign-in** is limited to admin pages and draft previews of this site (`safeNext`), so the login
  form cannot be used as an open redirect.

## Authorisation

Two roles: **Administrator** and **Editor**. The permission map is in [`lib/auth/permissions.ts`](../lib/auth/permissions.ts):
editors manage content, media, menus and inquiries; only administrators manage site settings and users, read the
activity log and delete inquiries.

- Every admin **page** calls `requirePageUser(permission)` (signed out → login page, wrong role → "You don't have
  access to this page").
- Every **Server Action** and route handler calls `requireUser(permission)` before it reads or writes anything.
  This is the real boundary; hiding a menu item is only a convenience.
- The proxy (`proxy.ts`) redirects requests without a session cookie to the login page early. It is an
  optimisation only, and is never relied on: a forged cookie passes the proxy and is then rejected by the
  session check.
- **Previews** of drafts (`/en/preview/…`) require a signed-in user and are sent with `noindex` and `no-store`.
- Business rules that protect access are enforced on the server too: administrators cannot change their own role or
  deactivate themselves, so there is always at least one active administrator. Accounts are deactivated, not
  deleted, which keeps the activity history intact.

## Cross-site request forgery

All changes go through Server Actions, which Next.js accepts only as `POST` requests whose `Origin` matches the
site's host. Together with the `SameSite=Lax` cookie this blocks requests started by other websites. TEST 09
replays a captured action with `Origin: https://evil.example` and a valid administrator cookie and checks that
nothing changes.

## Input validation and output encoding

- Every form is validated **on the server** with Zod schemas (types, lengths, formats, allowed values). The browser
  checks are only for convenience. Unique-constraint violations (slug, SKU, email) are turned into field messages.
- Links entered in the CMS (menus, buttons, Markdown) may only be site paths (`/…`), `https://`, `mailto:`, `tel:`
  or anchors. Anything else (for example `javascript:`) is refused when saving or dropped when rendering.
- React escapes all text by default. Markdown is rendered **without raw HTML** (`skipHtml`); images in Markdown are
  shown only from the site's own media library. Structured data (JSON-LD) is serialised with `<`, `>` and `&`
  escaped so it cannot close its `<script>` element. TEST 07 submits an inquiry containing script markup and
  checks that the admin inbox shows it as plain text without executing it.
- Database access goes through Drizzle ORM with bound parameters; no SQL is built from user input.

## File uploads

- Accepted types are identified by **content, not by file name**: images must decode with sharp (JPEG, PNG, WebP,
  AVIF); documents must be PDF (`%PDF-` signature) or DOCX/XLSX (Office Open XML packages). Macro-enabled Office
  files are refused. A text file renamed to `.png` is refused (TEST 08).
- Limits: images 10 MB and 80 megapixels (decompression bombs), documents 20 MB; 4 MB per file on Vercel
  (`UPLOAD_LIMIT_MB`). The CMS sends one file per request and checks the size before sending; the server checks it
  again. A converted image must also fit within the limit.
- Images are auto-rotated, limited to 3200 px, re-encoded as WebP and stripped of metadata such as camera data
  and GPS location (TEST 08 checks that the served file has no EXIF data).
- Files are stored under random 24-character names in `UPLOAD_DIR` (outside the web root), or with
  `MEDIA_STORAGE=database` in the table `media_files` (the default on Vercel). The media route serves
  a file only if its name matches the strict pattern **and** exists in the `media` table, so path traversal and
  guessing other files are not possible (TEST 08). Responses carry `X-Content-Type-Options: nosniff` and a
  sandboxing `Content-Security-Policy`; documents are sent as downloads (`Content-Disposition: attachment`).

## The public inquiry form

- A hidden honeypot field catches simple bots.
- Rate limits per visitor network address: 30 attempts and 5 accepted inquiries per 10 minutes, stored in
  PostgreSQL.
- Visitor IP addresses are **never stored in clear text** — only as an HMAC-SHA256 with the secret
  `IP_HASH_SECRET`, which is enough to apply the limits. Without that variable the key is derived from
  `DATABASE_URL`, whose password is not stored in the database, so a copy of the data alone cannot reverse it.
- The consent checkbox is required and the privacy notice is linked from the form.

## HTTP security headers

Set for every response (checked by TEST 09 on public and admin pages):

| Header | Value |
| --- | --- |
| `Content-Security-Policy` | `default-src 'self'`; scripts `'self' 'unsafe-inline'`; styles `'self' 'unsafe-inline'`; images `'self' data: blob:`; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-ancestors 'none'`; `upgrade-insecure-requests` with HTTPS |
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | camera, microphone, geolocation and interest-cohort disabled |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains` when `COOKIE_SECURE=true` (default on Vercel) |
| `X-Powered-By` | not sent |

Admin pages and previews additionally send `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`;
`robots.txt` disallows `/admin`, the preview paths and `/lang-redirect`.

Scripts need `'unsafe-inline'` because Next.js inserts small inline bootstrap scripts into cached pages; a
per-request nonce would make every public page uncacheable. XSS protection therefore rests on output encoding and
the Markdown rules above (see [Known limitations](09-known-limitations.md)).

## Visitor addresses behind a proxy

Sign-in throttling, form limits, sessions and the activity log need the visitor's address. `X-Forwarded-For` can be
written by anyone, so the application trusts only as many entries as there are reverse proxies in front of it
(`TRUSTED_PROXY_HOPS`, see [installation](03-installation.md)). Unit tests cover forged headers. Vercel replaces
the header with the visitor's address, so the default works there.

## Database connection and Supabase

- Connections to any database host other than `localhost` are always encrypted (TLS). The server certificate is
  checked when `DATABASE_SSL_CA` is set or `sslmode=verify-full` is used; otherwise the connection is encrypted
  but the certificate is not verified (libpq's `sslmode=require`), which protects against eavesdropping but not
  against an attacker who can redirect the connection. See [10](10-deploy-vercel-supabase.md#security).
- On Supabase, `db:migrate` and `db:deploy` close every table to the public Data API: grants to the `anon` and
  `authenticated` roles are revoked (also for future tables) and row level security is enabled. The application
  connects as the table owner and does not use the Data API.
- Preview deployments on Vercel never run migrations or load content into the shared database.

## Audit trail

The activity log records who created, changed, published, unpublished, archived or deleted content, who changed
settings and users, and sign-ins, with the time. Entries are kept when a user is deleted (the user reference becomes
empty). Administrators can filter it by type and user.

## Personal data

| Data | Where | Why |
| --- | --- | --- |
| Inquiry contact details and message, page it was sent from, browser name | `inquiries` | To answer the inquiry |
| Keyed hash of the visitor's IP address | `inquiries`, `rate_limits` | Spam and flooding limits |
| CMS users' name, email, role, last sign-in | `users` | Accounts |
| CMS users' IP address and browser for active sessions and recent sign-in attempts | `sessions`, `login_attempts` | Throttling and security review |

Administrators can delete an inquiry and its notes permanently (for example on a deletion request). There is no
automatic retention period yet — see [Known limitations](09-known-limitations.md).

## Dependencies

`npm audit --omit=dev` on 2 December 2026: **0 known vulnerabilities** in the packages the application runs with.
The full tree reports 4 moderate advisories, all in `esbuild` inside `drizzle-kit` (development tool used only to
generate migration files; the advisory concerns esbuild's development server, which is never started). Keep
dependencies updated (`npm outdated`, `npm audit`) as part of regular maintenance.

## OWASP Top 10 (2021) overview

| Risk | Measures |
| --- | --- |
| A01 Broken access control | Server-side permission checks on every page and action; no client-trusted roles; previews require sign-in; tested by replaying actions as editor and anonymous user |
| A02 Cryptographic failures | Argon2id passwords; hashed session tokens; HMAC for IPs; HSTS and `Secure` cookie with HTTPS |
| A03 Injection | ORM with bound parameters; Zod validation; React escaping; Markdown without HTML; link allow-list |
| A04 Insecure design | Separate working copy and live version for pages; publish rules checked on the server; last administrator protected |
| A05 Security misconfiguration | Security headers; no `X-Powered-By`; no default accounts; errors do not show stack traces in production |
| A06 Vulnerable components | `npm audit` clean for runtime packages; pinned lockfile |
| A07 Identification and authentication failures | Throttling, generic errors, session expiry, session revocation on password/role change |
| A08 Software and data integrity failures | Lockfile installs (`npm ci`); uploads validated by content |
| A09 Security logging and monitoring failures | Activity log in the CMS; server errors on standard output for the process manager. No alerting — see limitations |
| A10 Server-side request forgery | The server never fetches URLs supplied by users |

## Before going live

1. Serve the site only over HTTPS behind a reverse proxy; set `COOKIE_SECURE=true` and `TRUSTED_PROXY_HOPS`
   (both automatic on Vercel).
2. Generate a long random `IP_HASH_SECRET` and keep `.env` readable only by the service user. On Vercel, keep
   secrets in the project's environment variables and remove `INITIAL_ADMIN_PASSWORD` after the first sign-in.
3. Create named accounts for each person; do not share the administrator account.
4. Back up the database and the upload folder, and test a restore.
5. Keep the operating system, Node.js, PostgreSQL and npm packages updated.
6. Consider rate limiting and request size limits at the proxy as a first line of defence.
