# AURELIX — project status (2 December 2026)

**Status: complete and tested.** All phases of the brief are done: research and plan, database and backend,
public website (EN/TH), admin CMS, demonstration content and images, tests (TEST 01–10 and further checks),
three review passes and the documentation in `docs/`. The final results are in the
[testing report](06-testing-report.md); open points for a real launch are in
[Known limitations](09-known-limitations.md) (items marked *before going live*).

**Free hosting (ready to deploy).** The code is prepared and tested for Vercel (Hobby) + Supabase (Free): uploaded
files can be kept in the database, uploads go one file per request (4 MB on Vercel), and every production
deployment migrates the database, loads the demonstration content once and creates the first administrator. Guide:
[10 — Free hosting on Vercel and Supabase](10-deploy-vercel-supabase.md); test results in the
[testing report](06-testing-report.md#free-hosting-on-vercel-and-supabase). The Supabase project `aurelix-website`
(Singapore, Free plan) exists; the owner creates the Vercel project (sign-in with GitHub) and sets three environment
variables. A real deployment has not been made yet.

The source is in the GitHub repository
[tooyanpraq1-create/aurelix-website](https://github.com/tooyanpraq1-create/aurelix-website), branch `main`.
Snapshots of it are also kept in the project files at `/mnt/project-files/aurelix/snapshots/`. A copy of the
documentation is in `/mnt/project-files/aurelix/docs/`, and screenshots of the finished website and CMS
(demonstration content) are in `/mnt/project-files/aurelix/preview/final/`.

## Restoring the workspace in a fresh container

```bash
git clone https://github.com/tooyanpraq1-create/aurelix-website /home/user/aurelix
# or, without GitHub: tar -xzf /mnt/project-files/aurelix/snapshots/<latest>.tar.gz -C /home/user
cd /home/user/aurelix && npm ci
# PostgreSQL 16
pg_ctlcluster 16 main start
sudo -u postgres psql -c "CREATE ROLE aurelix LOGIN PASSWORD '<choose a local password>'"
sudo -u postgres createdb -O aurelix aurelix
sudo -u postgres createdb -O aurelix aurelix_test
cp .env.example .env   # then set DATABASE_URL and a random IP_HASH_SECRET (tests use the aurelix_test database)
npm run db:migrate && npm run db:seed
npm run admin:create -- --email <your email> --name "<your name>"
npm run dev
```

The `.env` file, uploaded files and development passwords are deliberately not part of the snapshot. The full
installation guide for a server is [03-installation.md](03-installation.md).
