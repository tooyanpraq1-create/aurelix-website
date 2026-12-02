import { sql } from 'drizzle-orm'
import type { DB } from '@/lib/db'

/**
 * Supabase publishes the `public` schema through its Data API (REST and GraphQL) to the roles `anon` and
 * `authenticated`, and grants them every new table by default. This application talks to PostgreSQL directly
 * and never uses that API, so the tables are closed to those roles: their privileges are revoked, the default
 * grants for future tables are removed and row level security is enabled (without policies nothing is
 * visible through the API). The application's own role owns the tables and is not affected.
 *
 * Runs after every migration. On a database without these roles (plain PostgreSQL) it does nothing.
 * Returns true when the database is a Supabase database and was locked down.
 */
export async function lockDownSupabaseApi(db: DB): Promise<boolean> {
  const roles = await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM pg_roles WHERE rolname IN ('anon', 'authenticated')`)
  if (Number(roles.rows[0]?.n ?? 0) < 2) return false
  await db.execute(
    sql.raw(`DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$`),
  )
  await db.execute(sql.raw('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated'))
  await db.execute(sql.raw('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated'))
  await db.execute(sql.raw('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated'))
  await db.execute(sql.raw('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated'))
  return true
}
