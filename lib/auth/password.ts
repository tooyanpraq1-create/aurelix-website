import 'server-only'
import { hash, verify } from '@node-rs/argon2'

/**
 * Argon2id with the OWASP Password Storage Cheat Sheet minimum configuration:
 * m = 19 MiB, t = 2, p = 1.
 */
const ARGON2_OPTIONS = {
  algorithm: 2, // Argon2id
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const

export async function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS)
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password)
  } catch {
    return false
  }
}

/** A real hash used to equalise timing when the e-mail address does not exist. */
let dummyHash: string | null = null
export async function verifyAgainstDummy(password: string) {
  dummyHash ??= await hashPassword('aurelix-timing-equaliser-' + Math.random())
  await verifyPassword(dummyHash, password)
  return false
}
