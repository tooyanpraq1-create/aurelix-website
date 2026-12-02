/**
 * End-to-end test runner. Prepares an isolated test database and upload folder, creates one
 * administrator and one editor with random one-time passwords, builds the production bundle and runs
 * the Playwright suite against `next start` (never the dev server).
 *
 *   npm run test:e2e                         full run: reset test DB, seed, build, test
 *   npm run test:e2e -- --no-build           reuse the existing production build
 *   npm run test:e2e -- --prepare-only       reset, seed and build, but do not run the tests
 *   npm run test:e2e -- tests/e2e/x.spec.ts  any other argument is passed to Playwright
 *
 * The database name must end in "_test" (default: the DATABASE_URL database renamed to aurelix_test,
 * or E2E_DATABASE_URL). Development data is never touched.
 */
import 'dotenv/config'
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'

const argv = process.argv.slice(2)
const noBuild = argv.includes('--no-build')
const prepareOnly = argv.includes('--prepare-only')
const playwrightArgs = argv.filter((a) => a !== '--no-build' && a !== '--prepare-only')

function testDatabaseUrl() {
  if (process.env.E2E_DATABASE_URL) return process.env.E2E_DATABASE_URL
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL (or E2E_DATABASE_URL) first.')
  const url = new URL(process.env.DATABASE_URL)
  url.pathname = '/aurelix_test'
  return url.toString()
}

const databaseUrl = testDatabaseUrl()
const dbName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1))
if (!dbName.endsWith('_test')) {
  console.error(`Refusing to run: the end-to-end database name must end with "_test" (got "${dbName}").`)
  process.exit(1)
}

const port = process.env.E2E_PORT ?? '3100'
const oneTimePassword = () => randomBytes(18).toString('base64url')
type Env = Record<string, string | undefined>
const env: Env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  UPLOAD_DIR: 'storage/e2e-uploads',
  SITE_URL: `http://localhost:${port}`,
  COOKIE_SECURE: 'false',
  TRUSTED_PROXY_HOPS: '1',
  IP_HASH_SECRET: randomBytes(32).toString('hex'),
  E2E_PORT: port,
  E2E_ADMIN_EMAIL: 'e2e-admin@aurelix.example',
  E2E_ADMIN_PASSWORD: oneTimePassword(),
  E2E_EDITOR_EMAIL: 'e2e-editor@aurelix.example',
  E2E_EDITOR_PASSWORD: oneTimePassword(),
}
// next build / next start choose their own NODE_ENV.
delete env.NODE_ENV

function run(label: string, cmd: string, args: string[], extra: Env = {}) {
  console.log(`\n▶ ${label}`)
  const r = spawnSync(cmd, args, { stdio: 'inherit', env: { ...env, ...extra } as NodeJS.ProcessEnv })
  if (r.status !== 0) {
    console.error(`✖ ${label} failed`)
    process.exit(r.status ?? 1)
  }
}

const tsx = ['tsx', '--conditions=react-server']
run(`Reset test database "${dbName}"`, 'npx', [...tsx, 'scripts/reset.ts', '--yes'])
run('Seed demonstration content', 'npx', [...tsx, 'scripts/seed.ts'])
run('Create test administrator', 'npx', [...tsx, 'scripts/create-admin.ts', '--email', env.E2E_ADMIN_EMAIL!, '--name', 'Test Administrator', '--role', 'admin'], { ADMIN_PASSWORD: env.E2E_ADMIN_PASSWORD })
run('Create test editor', 'npx', [...tsx, 'scripts/create-admin.ts', '--email', env.E2E_EDITOR_EMAIL!, '--name', 'Test Editor', '--role', 'editor'], { ADMIN_PASSWORD: env.E2E_EDITOR_PASSWORD })
if (!noBuild) run('Production build', 'npx', ['next', 'build'])
if (!prepareOnly) run('Playwright end-to-end tests', 'npx', ['playwright', 'test', '--trace', 'off', ...playwrightArgs])
