/**
 * Creates the first administrator (or any user), or resets a user's password.
 * No credentials are stored in the source code: the password is typed in (hidden)
 * or read from the ADMIN_PASSWORD environment variable for non-interactive setups.
 *
 * Usage:
 *   npm run admin:create -- --email you@example.com --name "Your Name" [--role admin|editor]
 *   npm run admin:create -- --email you@example.com --reset-password
 */
import 'dotenv/config'
import { eq } from 'drizzle-orm'
import { closeDb, db } from '@/lib/db'
import { sessions, users } from '@/lib/db/schema'
import { hashPassword } from '@/lib/auth/password'
import { passwordSchema, userCreateSchema } from '@/lib/validation'

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : undefined
}

function promptHidden(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin
    if (!stdin.isTTY) {
      reject(new Error('No interactive terminal. Set the ADMIN_PASSWORD environment variable instead.'))
      return
    }
    process.stdout.write(question)
    stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')
    let value = ''
    const cleanup = () => {
      stdin.setRawMode(false)
      stdin.pause()
      stdin.removeListener('data', onData)
    }
    function onData(chunk: string) {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          cleanup()
          process.stdout.write('\n')
          resolve(value)
          return
        }
        if (ch === '\u0003') {
          cleanup()
          process.stdout.write('\n')
          reject(new Error('Cancelled.'))
          return
        }
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1)
        else value += ch
      }
    }
    stdin.on('data', onData)
  })
}

async function readPassword() {
  const fromEnv = process.env.ADMIN_PASSWORD
  if (fromEnv) return fromEnv
  const first = await promptHidden('Password (min. 12 characters): ')
  const second = await promptHidden('Repeat password: ')
  if (first !== second) throw new Error('Passwords do not match.')
  return first
}

async function main() {
  const email = arg('email')?.trim().toLowerCase()
  if (!email) throw new Error('Missing --email. Example: npm run admin:create -- --email you@example.com --name "Your Name"')
  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1)

  if (process.argv.includes('--reset-password')) {
    if (!existing) throw new Error(`No user with email ${email}.`)
    const password = passwordSchema.parse(await readPassword())
    await db
      .update(users)
      .set({ passwordHash: await hashPassword(password), passwordChangedAt: new Date(), isActive: true, updatedAt: new Date() })
      .where(eq(users.id, existing.id))
    await db.delete(sessions).where(eq(sessions.userId, existing.id))
    console.log(`✔ Password reset for ${email}. Existing sessions were signed out.`)
    return
  }

  if (existing) throw new Error(`A user with email ${email} already exists. Use --reset-password to change the password.`)
  const parsed = userCreateSchema.safeParse({
    email,
    name: arg('name') ?? '',
    role: arg('role') ?? 'admin',
    password: await readPassword(),
  })
  if (!parsed.success) throw new Error(parsed.error.issues.map((i) => i.message).join('; '))
  const v = parsed.data
  await db.insert(users).values({ email: v.email, name: v.name, role: v.role, passwordHash: await hashPassword(v.password), passwordChangedAt: new Date() })
  console.log(`✔ Created ${v.role} ${v.email}. Sign in at /admin/login.`)
}

main()
  .catch((err) => {
    console.error('✖', err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(closeDb)
