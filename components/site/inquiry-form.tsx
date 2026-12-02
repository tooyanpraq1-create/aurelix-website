'use client'

import { useActionState, useEffect, useId, useRef, useState } from 'react'
import { submitInquiry, type InquiryFormState } from '@/lib/actions/inquiry'
import { AlertIcon, ArrowRight, CheckIcon } from '@/components/icons'
import { cx } from '@/lib/utils'

export type InquiryFormLabels = {
  fieldName: string
  fieldCompany: string
  fieldEmail: string
  fieldPhone: string
  fieldCountry: string
  fieldDepartment: string
  fieldSubject: string
  fieldMessage: string
  fieldProduct: string
  fieldConsent: string
  privacy: string
  required: string
  sendInquiry: string
  sending: string
  formSuccessTitle: string
  formSuccessBody: string
  formSuccessNext: string
  formErrorSummary: string
  formRateLimited: string
  formServerError: string
  sendAnother: string
  departments: Record<string, string>
  errors: Record<string, string>
}

type Props = {
  locale: 'en' | 'th'
  labels: InquiryFormLabels
  sourcePath: string
  privacyHref: string
  product?: { id: number; label: string }
  defaultDepartment?: string
  defaultSubject?: string
}

const initial: InquiryFormState = { status: 'idle' }

export function InquiryForm(props: Props) {
  const [round, setRound] = useState(0)
  return <InquiryFormInner key={round} {...props} onReset={() => setRound((r) => r + 1)} />
}

function InquiryFormInner({ locale, labels, sourcePath, privacyHref, product, defaultDepartment = 'general', defaultSubject = '', onReset }: Props & { onReset: () => void }) {
  const [state, action, pending] = useActionState(submitInquiry, initial)
  const id = useId()
  const summaryRef = useRef<HTMLDivElement>(null)
  const successRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (state.status === 'error') summaryRef.current?.focus()
    if (state.status === 'success') successRef.current?.focus()
  }, [state])

  if (state.status === 'success') {
    return (
      <div className="border border-signal-green/30 bg-[#eef8f2] p-6 sm:p-8" role="status">
        <div className="flex items-start gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center bg-signal-green text-white">
            <CheckIcon size={22} />
          </span>
          <div>
            <h3 ref={successRef} tabIndex={-1} className="text-xl font-semibold text-graphite-950 outline-none">
              {labels.formSuccessTitle}
            </h3>
            <p className="mt-3 text-graphite-800">
              {labels.formSuccessBody}: <strong className="font-mono text-graphite-950">{state.reference}</strong>
            </p>
            <p className="mt-2 text-[0.95rem] text-titanium-600">{labels.formSuccessNext}</p>
            <button type="button" onClick={onReset} className="mt-6 inline-flex min-h-11 items-center border border-graphite-950/25 px-5 text-sm font-semibold text-graphite-950 hover:border-graphite-950">
              {labels.sendAnother}
            </button>
          </div>
        </div>
      </div>
    )
  }

  const v = state.values ?? {}
  const err = state.errors ?? {}
  const fid = (name: string) => `${id}-${name}`
  const errorText = (name: string) => (err[name] ? (labels.errors[err[name]!] ?? err[name]) : null)
  const summaryMessage = state.message ? labels[state.message] : null
  const errorFields = Object.keys(err)
  // The privacy notice is linked where the consent sentence names it ({privacy}); without the marker it follows the sentence.
  const [consentBefore, consentAfter = ''] = labels.fieldConsent.includes('{privacy}')
    ? labels.fieldConsent.split('{privacy}', 2)
    : [`${labels.fieldConsent} `]

  const fieldClass = (name: string) =>
    cx(
      'mt-2 block w-full border bg-white px-4 py-3 text-[0.98rem] text-graphite-950 placeholder:text-titanium-600 transition-colors',
      'focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/25',
      err[name] ? 'border-signal-red' : 'border-titanium-300 hover:border-titanium-500',
    )

  const renderLabel = (name: string, text: string, required?: boolean) => (
    <label htmlFor={fid(name)} className="text-sm font-medium text-graphite-900">
      {text}
      {required ? (
        <span className="text-signal-red" aria-hidden="true">
          {' '}
          *
        </span>
      ) : null}
      {required ? <span className="sr-only"> ({labels.required})</span> : null}
    </label>
  )

  const renderError = (name: string) => {
    const t = errorText(name)
    if (!t) return null
    return (
      <p id={`${fid(name)}-error`} className="mt-2 flex items-start gap-1.5 text-sm text-signal-red">
        <AlertIcon size={16} className="mt-0.5 shrink-0" />
        {t}
      </p>
    )
  }

  const described = (name: string) => (err[name] ? `${fid(name)}-error` : undefined)

  return (
    <form action={action} noValidate className="space-y-6" aria-describedby={summaryMessage ? `${id}-summary` : undefined}>
      {summaryMessage ? (
        <div ref={summaryRef} tabIndex={-1} id={`${id}-summary`} role="alert" className="border-l-4 border-signal-red bg-[#fdf0ef] p-4 outline-none">
          <p className="font-semibold text-signal-red">{summaryMessage}</p>
          {errorFields.length ? (
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-graphite-800">
              {errorFields.map((f) => (
                <li key={f}>
                  {/* inline-block with a 24px line box: links stay at least 24px tall (WCAG 2.5.8 target size) */}
                  <a href={`#${fid(f)}`} className="inline-block leading-6 underline underline-offset-2">
                    {errorText(f)}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="sourcePath" value={sourcePath} />
      {product ? <input type="hidden" name="productId" value={product.id} /> : null}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={fid('hp')}>Leave this field empty</label>
        <input id={fid('hp')} type="text" name="hp_confirm" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      {product ? (
        <div className="border border-titanium-200 bg-titanium-50 px-4 py-3 text-sm">
          <span className="text-titanium-600">{labels.fieldProduct}: </span>
          <strong className="font-semibold text-graphite-950">{product.label}</strong>
        </div>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          {renderLabel("name", labels.fieldName, true)}
          <input id={fid('name')} name="name" type="text" autoComplete="name" required maxLength={120} defaultValue={v.name} aria-invalid={!!err.name} aria-describedby={described('name')} className={fieldClass('name')} />
          {renderError("name")}
        </div>
        <div>
          {renderLabel("company", labels.fieldCompany)}
          <input id={fid('company')} name="company" type="text" autoComplete="organization" maxLength={160} defaultValue={v.company} aria-invalid={!!err.company} aria-describedby={described('company')} className={fieldClass('company')} />
          {renderError("company")}
        </div>
        <div>
          {renderLabel("email", labels.fieldEmail, true)}
          <input id={fid('email')} name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} defaultValue={v.email} aria-invalid={!!err.email} aria-describedby={described('email')} className={fieldClass('email')} />
          {renderError("email")}
        </div>
        <div>
          {renderLabel("phone", labels.fieldPhone)}
          <input id={fid('phone')} name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={40} defaultValue={v.phone} aria-invalid={!!err.phone} aria-describedby={described('phone')} className={fieldClass('phone')} />
          {renderError("phone")}
        </div>
        <div>
          {renderLabel("country", labels.fieldCountry)}
          <input id={fid('country')} name="country" type="text" autoComplete="country-name" maxLength={80} defaultValue={v.country} aria-invalid={!!err.country} aria-describedby={described('country')} className={fieldClass('country')} />
          {renderError("country")}
        </div>
        <div>
          {renderLabel("department", labels.fieldDepartment, true)}
          <select id={fid('department')} name="department" required defaultValue={v.department || defaultDepartment} aria-invalid={!!err.department} aria-describedby={described('department')} className={cx(fieldClass('department'), 'select-field pr-11')}>
            {Object.entries(labels.departments).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
          {renderError("department")}
        </div>
      </div>
      <div>
        {renderLabel("subject", labels.fieldSubject)}
        <input id={fid('subject')} name="subject" type="text" maxLength={200} defaultValue={v.subject ?? defaultSubject} aria-invalid={!!err.subject} aria-describedby={described('subject')} className={fieldClass('subject')} />
        {renderError("subject")}
      </div>
      <div>
        {renderLabel("message", labels.fieldMessage, true)}
        <textarea id={fid('message')} name="message" rows={6} required minLength={20} maxLength={5000} defaultValue={v.message} aria-invalid={!!err.message} aria-describedby={described('message')} className={fieldClass('message')} />
        {renderError("message")}
      </div>
      <div>
        <div className="flex items-start gap-3">
          <input
            id={fid('consent')}
            name="consent"
            type="checkbox"
            required
            defaultChecked={v.consent === 'on'}
            aria-invalid={!!err.consent}
            aria-describedby={described('consent')}
            className="mt-1 size-5 shrink-0 accent-blue-600"
          />
          <label htmlFor={fid('consent')} className="text-sm leading-relaxed text-graphite-800">
            {consentBefore}
            <a href={privacyHref} className="font-medium text-blue-700 underline underline-offset-2">
              {labels.privacy}
            </a>
            {consentAfter}
            <span className="text-signal-red" aria-hidden="true">
              {' '}
              *
            </span>
          </label>
        </div>
        {renderError("consent")}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="group inline-flex min-h-12 items-center gap-3 bg-blue-600 px-7 font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? labels.sending : labels.sendInquiry}
        {!pending ? <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" /> : null}
      </button>
    </form>
  )
}
