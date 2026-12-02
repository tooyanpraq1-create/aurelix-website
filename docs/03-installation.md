# 03 — Installation and configuration

This guide sets up the website and CMS on a single Linux server. The same steps work on macOS and Windows
for local development. To run it without a server of your own (Vercel + Supabase, free plans), follow
[10 — Free hosting on Vercel and Supabase](10-deploy-vercel-supabase.md) instead.

## 1. Requirements

| Component | Version | Notes |
| --- | --- | --- |
| Node.js | 20.9 or newer (22 LTS recommended) | Developed and tested on 22 |
| PostgreSQL | 14 or newer | Developed and tested on 16 |
| Disk | ~1 GB plus uploads | Uploaded files are stored on disk (`UPLOAD_DIR`) |
| Reverse proxy | nginx, Caddy or similar | Required in production for HTTPS and correct visitor IP addresses |

`sharp` (image processing) and `@node-rs/argon2` (password hashing) install prebuilt binaries for Linux x64/arm64,
macOS and Windows. No other system packages are needed.

## 2. Database

Create an empty database and a user that owns it:

```sql
CREATE USER aurelix WITH PASSWORD 'a-long-random-password';
CREATE DATABASE aurelix OWNER aurelix;
```

The application creates and updates its own tables (`npm run db:migrate`). It needs no superuser rights.

## 3. Configuration (environment variables)

Copy `.env.example` to `.env` (or set the variables in your process manager). **Never commit `.env`.**

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | yes | `postgres://aurelix:…@localhost:5432/aurelix` | PostgreSQL connection (`POSTGRES_URL` is accepted too). Connections to hosts other than `localhost` always use TLS; `sslmode` follows libpq: `require` encrypts without checking the certificate, `verify-full` also checks it (system CAs or `DATABASE_SSL_CA`), `disable` turns TLS off. |
| `DATABASE_SSL_CA` | no | PEM text of the provider's CA certificate | Checks the database server's certificate (with `sslmode=verify-full` also the host name). |
| `DATABASE_POOL_MAX` | no | `10` (default; `5` on Vercel) | Connections per application instance. |
| `SITE_URL` | yes (Vercel: optional) | `https://www.example.com` | Public address without trailing slash. On Vercel the default is the project's production domain. Used for canonical URLs, the sitemap, `robots.txt`, Open Graph and structured data. The SEO overview warns while it still points to `localhost`. |
| `IP_HASH_SECRET` | recommended | 64 random hex characters | Visitor IP addresses are stored only as keyed hashes (rate limiting). Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Without it a key derived from `DATABASE_URL` is used. |
| `MEDIA_STORAGE` | no | `disk` (default) or `database` | Where uploaded files are kept: in `UPLOAD_DIR`, or in the database table `media_files` (default on Vercel, whose functions have no persistent disk). Switching does not move existing files. |
| `UPLOAD_DIR` | no | `storage/uploads` (default) or `/var/lib/aurelix/uploads` | Where uploaded media is stored with `MEDIA_STORAGE=disk`. Must be writable and persistent; include it in backups. |
| `UPLOAD_LIMIT_MB` | no | `10` | Largest upload per file. Default: images 10 MB, documents 20 MB (the maximum); 4 MB on Vercel, which accepts at most 4.5 MB per request. |
| `COOKIE_SECURE` | production: yes | `true` | Adds the `Secure` flag to the session cookie, `Strict-Transport-Security` and `upgrade-insecure-requests`. Set `true` whenever the site is served over HTTPS. On Vercel it defaults to `true`. |
| `TRUSTED_PROXY_HOPS` | production: yes | `1` | Number of reverse proxies that append to `X-Forwarded-For`. `1` = one proxy (nginx/Caddy), `2` = CDN + proxy. The address that many places from the right is used for sign-in throttling, form rate limits and the activity log. Without a proxy, visitors could forge the header. |

Changing `SITE_URL` needs a restart. All other content and company details (name, address, phone, email,
social links, default language, the demonstration notice) are edited in the CMS under *Site settings*.

## 4. Install, migrate, create the first administrator

```bash
npm ci
npm run db:migrate
npm run db:seed          # optional — demonstration content; skip it for a site with real content only
npm run admin:create -- --email it@example.com --name "IT Administrator"
```

`admin:create` asks for the password with hidden input (at least 12 characters). For automated setups pass it
through the environment instead: `ADMIN_PASSWORD='…' npm run admin:create -- --email … --name …`.
No password or account is stored in the source code, and there is no self-registration: further users are
created by an administrator in the CMS (*Users → New user*), who passes the initial password on through a
separate channel; users then change it under *My account*.

Forgotten password: an administrator sets a new one under *Users*, or, if no administrator can sign in,
`npm run admin:create -- --email it@example.com --reset-password` on the server.

For automated deployments, `npm run db:deploy` does all of this in one idempotent step: it applies migrations,
loads the demonstration content only into an empty database (`db:seed -- --if-empty`) and creates the first
administrator from `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` (optional `INITIAL_ADMIN_NAME`) only while
there is no user. Vercel runs it before every production build (`npm run vercel-build`, see
[10](10-deploy-vercel-supabase.md)).

## 5. Build and run

```bash
npm run build
NODE_ENV=production npm start -- -p 3000      # listens on port 3000
```

Run it under a process manager so it restarts on failure and after reboots, e.g. systemd:

```ini
# /etc/systemd/system/aurelix.service
[Unit]
Description=AURELIX website
After=network.target postgresql.service

[Service]
WorkingDirectory=/srv/aurelix
EnvironmentFile=/srv/aurelix/.env
ExecStart=/usr/bin/npm start -- -p 3000
Restart=always
User=aurelix

[Install]
WantedBy=multi-user.target
```

Run **one** application instance per database. Published pages are cached in the instance's memory and on its
disk and refreshed when content changes; several instances would not refresh each other's caches
(see [09 Known limitations](09-known-limitations.md)).

## 6. Reverse proxy (HTTPS)

Example for nginx (Caddy works the same with less configuration):

```nginx
server {
  listen 443 ssl http2;
  server_name www.example.com;
  # ssl_certificate …; ssl_certificate_key …;

  client_max_body_size 25m;            # uploads: images 10 MB, documents 20 MB

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;   # TRUSTED_PROXY_HOPS=1
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
server { listen 80; server_name www.example.com; return 301 https://$host$request_uri; }
```

Then set `COOKIE_SECURE=true`, `TRUSTED_PROXY_HOPS=1` and `SITE_URL=https://www.example.com` and restart.

## 7. Backups and restore

Back up both, at the same time:

1. the database: `pg_dump -Fc aurelix > aurelix-$(date +%F).dump`
2. the upload folder (`UPLOAD_DIR`)

Restore with `pg_restore -d aurelix --clean aurelix-YYYY-MM-DD.dump` and copy the upload folder back. The database
refers to files by name, so a database restored without its files shows missing images. Then clear the cache of
rendered pages and restart, so visitors get pages built from the restored data:

```bash
npm run cache:clear
sudo systemctl restart aurelix
```

## 8. Updating the application

```bash
git pull               # or copy the new release
npm ci
npm run db:migrate     # applies new migrations only; existing content is kept
npm run build
sudo systemctl restart aurelix
```

## 9. Replacing the demonstration content

The demonstration content can be edited or deleted item by item in the CMS. To start from an empty site instead,
run `npm run db:reset -- --yes` **before** going live (it deletes all content, users and uploads and clears the
page cache), then `npm run admin:create` and restart the application. Remember to switch off the demonstration notice in *Site settings* once all sample
content has been replaced.

## 10. Running the tests

```bash
npm test                     # unit tests, no database needed
createdb -O aurelix aurelix_test
npm run test:e2e             # end-to-end, accessibility, responsive and SEO tests
```

`test:e2e` uses a separate database whose name must end in `_test` (by default `aurelix_test` on the server from
`DATABASE_URL`, or `E2E_DATABASE_URL`). It resets that database, loads the demonstration content, creates
throw-away test accounts with random passwords, builds the application and starts it on port 3100.
Add `-- --no-build` to reuse an existing build, or Playwright filters such as `-- 07-` to run one file.
