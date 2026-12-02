'use server'

import { and, eq, isNull, or } from 'drizzle-orm'
import { headers } from 'next/headers'
import { getClientIp } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { inquiries, productCategories, products } from '@/lib/db/schema'
import { inquiryReference } from '@/lib/inquiry-reference'
import { consumeRateLimit, hashIp } from '@/lib/rate-limit'
import { fieldErrors, inquirySchema } from '@/lib/validation'

export type InquiryFormState = {
  status: 'idle' | 'success' | 'error'
  /** Field → dictionary error key */
  errors?: Record<string, string>
  message?: 'formErrorSummary' | 'formRateLimited' | 'formServerError'
  reference?: string
  values?: Record<string, string>
}

const FIELDS = ['name', 'company', 'email', 'phone', 'country', 'department', 'subject', 'message'] as const

/** Public inquiry form. Validated on the server, rate limited per (hashed) IP, stored in the database. */
export async function submitInquiry(_prev: InquiryFormState, formData: FormData): Promise<InquiryFormState> {
  const values: Record<string, string> = {}
  for (const f of FIELDS) values[f] = String(formData.get(f) ?? '').slice(0, 6000)
  values.consent = formData.get('consent') === 'on' ? 'on' : ''

  // Honeypot: real visitors never see or fill this field.
  if (String(formData.get('hp_confirm') ?? '') !== '') return { status: 'error', message: 'formServerError', values }

  const ip = await getClientIp()
  const ipHash = hashIp(ip)
  // Cap all attempts (valid or not) so the endpoint cannot be hammered.
  if (!(await consumeRateLimit(`inquiry-attempt:${ipHash}`, 30, 600))) return { status: 'error', message: 'formRateLimited', values }

  const locale = formData.get('locale') === 'th' ? 'th' : 'en'
  const sourcePath = String(formData.get('sourcePath') ?? '')
  const parsed = inquirySchema.safeParse({
    ...values,
    consent: values.consent === 'on',
    productId: formData.get('productId'),
    locale,
    sourcePath: sourcePath.startsWith('/') ? sourcePath.slice(0, 300) : '',
  })
  if (!parsed.success) return { status: 'error', errors: fieldErrors(parsed.error), message: 'formErrorSummary', values }
  const input = parsed.data

  let productId: number | null = null
  let productReference = ''
  if (input.productId) {
    const [p] = await db
      .select({ id: products.id, sku: products.sku, nameEn: products.nameEn })
      .from(products)
      .leftJoin(productCategories, eq(productCategories.id, products.categoryId))
      .where(and(eq(products.id, input.productId), eq(products.status, 'published'), or(isNull(products.categoryId), eq(productCategories.status, 'published'))))
      .limit(1)
    if (p) {
      productId = p.id
      productReference = `${p.sku} — ${p.nameEn}`
    }
  }

  if (!(await consumeRateLimit(`inquiry:${ipHash}`, 5, 600))) return { status: 'error', message: 'formRateLimited', values }

  try {
    const userAgent = ((await headers()).get('user-agent') ?? '').slice(0, 400)
    const [row] = await db
      .insert(inquiries)
      .values({
        type: productId ? 'product' : 'general',
        status: 'new',
        name: input.name,
        company: input.company,
        email: input.email,
        phone: input.phone,
        country: input.country,
        department: input.department,
        subject: input.subject,
        message: input.message,
        productId,
        productReference,
        locale: input.locale,
        consent: true,
        ipHash,
        userAgent,
        sourcePath: input.sourcePath,
      })
      .returning({ id: inquiries.id })
    return { status: 'success', reference: inquiryReference(row.id) }
  } catch (err) {
    console.error('Failed to store inquiry', err)
    return { status: 'error', message: 'formServerError', values }
  }
}
