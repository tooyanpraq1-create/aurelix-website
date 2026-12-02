'use client'

import { useId } from 'react'
import { cx } from '@/lib/utils'

/**
 * Accessible form controls for the admin.
 * Every control has a visible <label>, help text and errors are linked with aria-describedby,
 * and invalid fields are marked with aria-invalid (WCAG 1.3.1, 3.3.1, 3.3.2).
 */

/**
 * Help line under a URL slug field: the address the item gets, plus a warning when the address of a published item
 * is being changed (there are no automatic redirects, so the old address stops working).
 */
export function slugHelp(prefix: string, slug: string, savedSlug: string, published: boolean): React.ReactNode {
  const path = `${prefix}${slug || '…'}`
  if (!published || !savedSlug || slug === savedSlug) return path
  return (
    <>
      {path}
      <br />
      <strong className="font-semibold text-signal-amber">The old address {prefix + savedSlug} will stop working.</strong> Links and search results that
      point to it will show “Page not found”.
    </>
  )
}

type BaseProps = {
  label: string
  help?: React.ReactNode
  error?: string
  required?: boolean
  className?: string
  id?: string
}

export function FieldShell({
  id,
  label,
  help,
  error,
  required,
  className,
  children,
  counter,
  labelSuffix,
}: BaseProps & { id: string; children: React.ReactNode; counter?: React.ReactNode; labelSuffix?: React.ReactNode }) {
  return (
    <div className={cx('min-w-0', className)}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="adm-label">
          {label}
          {required ? (
            <span className="ml-0.5 text-signal-red" aria-hidden="true">
              *
            </span>
          ) : null}
          {required ? <span className="sr-only"> (required)</span> : null}
          {labelSuffix}
        </label>
        {counter}
      </div>
      {children}
      {help ? (
        <p id={`${id}-help`} className="adm-help mt-1.5">
          {help}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="adm-error mt-1.5">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function describedBy(id: string, help?: unknown, error?: string) {
  const ids = [help ? `${id}-help` : null, error ? `${id}-error` : null].filter(Boolean)
  return ids.length ? ids.join(' ') : undefined
}

function Counter({ value, max }: { value: string; max?: number }) {
  if (!max) return null
  const over = value.length > max
  return (
    <span className={cx('font-mono text-[0.7rem] tabular-nums', over ? 'text-signal-red' : 'text-titanium-600')} aria-hidden={!over}>
      {value.length}/{max}
    </span>
  )
}

export function TextInput({
  label,
  value,
  onChange,
  help,
  error,
  required,
  className,
  max,
  type = 'text',
  placeholder,
  mono,
  lang,
  autoComplete,
  disabled,
  id: idProp,
  inputMode,
}: BaseProps & {
  value: string
  onChange: (v: string) => void
  max?: number
  type?: 'text' | 'email' | 'url' | 'password' | 'number' | 'datetime-local' | 'search'
  placeholder?: string
  mono?: boolean
  lang?: string
  autoComplete?: string
  disabled?: boolean
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
}) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <FieldShell id={id} label={label} help={help} error={error} required={required} className={className} counter={<Counter value={value} max={max} />}>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cx('adm-input', mono && 'font-mono text-[0.875rem]')}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, help, error)}
        aria-required={required || undefined}
        placeholder={placeholder}
        lang={lang}
        autoComplete={autoComplete ?? 'off'}
        disabled={disabled}
        inputMode={inputMode}
      />
    </FieldShell>
  )
}

export function TextArea({
  label,
  value,
  onChange,
  help,
  error,
  required,
  className,
  max,
  rows = 4,
  placeholder,
  lang,
  mono,
  id: idProp,
}: BaseProps & { value: string; onChange: (v: string) => void; max?: number; rows?: number; placeholder?: string; lang?: string; mono?: boolean }) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <FieldShell id={id} label={label} help={help} error={error} required={required} className={className} counter={<Counter value={value} max={max} />}>
      <textarea
        id={id}
        value={value}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
        className={cx('adm-input', mono && 'font-mono text-[0.85rem]')}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, help, error)}
        aria-required={required || undefined}
        placeholder={placeholder}
        lang={lang}
      />
    </FieldShell>
  )
}

export function SelectInput({
  label,
  value,
  onChange,
  options,
  help,
  error,
  required,
  className,
  id: idProp,
  disabled,
}: BaseProps & { value: string; onChange: (v: string) => void; options: { value: string; label: string; disabled?: boolean }[]; disabled?: boolean }) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <FieldShell id={id} label={label} help={help} error={error} required={required} className={className}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="adm-input"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, help, error)}
        aria-required={required || undefined}
        disabled={disabled}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  )
}

export function Checkbox({
  label,
  checked,
  onChange,
  help,
  className,
  disabled,
}: {
  label: React.ReactNode
  checked: boolean
  onChange: (v: boolean) => void
  help?: React.ReactNode
  className?: string
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className={cx('flex items-start gap-3', className)}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        aria-describedby={help ? `${id}-help` : undefined}
        className="mt-0.5 size-[1.125rem] shrink-0 accent-blue-600"
      />
      <div>
        <label htmlFor={id} className="text-sm font-medium text-graphite-950">
          {label}
        </label>
        {help ? (
          <p id={`${id}-help`} className="adm-help mt-0.5">
            {help}
          </p>
        ) : null}
      </div>
    </div>
  )
}

/**
 * English + Thai versions of one field, side by side on wide screens.
 * English is the required base language; Thai falls back to English on the website when empty.
 */
export function LocalizedField({
  label,
  en,
  th,
  onEn,
  onTh,
  errorEn,
  errorTh,
  required,
  help,
  max,
  multiline,
  rows,
  markdown,
  className,
}: {
  label: string
  en: string
  th: string
  onEn: (v: string) => void
  onTh: (v: string) => void
  errorEn?: string
  errorTh?: string
  required?: boolean
  help?: React.ReactNode
  max?: number
  multiline?: boolean
  rows?: number
  markdown?: boolean
  className?: string
}) {
  const helpText = (
    <>
      {help}
      {markdown ? (
        <>
          {help ? ' ' : null}Markdown: <code className="font-mono">## Heading</code>, <code className="font-mono">**bold**</code>,{' '}
          <code className="font-mono">- list</code>, <code className="font-mono">[link](/products)</code>.
        </>
      ) : null}
    </>
  )
  const common = { max, required: false }
  return (
    <fieldset className={cx('min-w-0', className)}>
      <legend className="sr-only">{label}</legend>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {multiline || markdown ? (
          <>
            <TextArea label={`${label} · EN`} value={en} onChange={onEn} error={errorEn} rows={rows ?? (markdown ? 10 : 3)} {...common} required={required} lang="en" mono={markdown} />
            <TextArea
              label={`${label} · TH`}
              value={th}
              onChange={onTh}
              error={errorTh}
              rows={rows ?? (markdown ? 10 : 3)}
              {...common}
              lang="th"
              mono={markdown}
            />
          </>
        ) : (
          <>
            <TextInput label={`${label} · EN`} value={en} onChange={onEn} error={errorEn} {...common} required={required} lang="en" />
            <TextInput label={`${label} · TH`} value={th} onChange={onTh} error={errorTh} {...common} lang="th" />
          </>
        )}
      </div>
      {help || markdown ? <p className="adm-help mt-1.5">{helpText}</p> : null}
    </fieldset>
  )
}

export function FormSection({ title, description, children, id }: { title: string; description?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="adm-card scroll-mt-24" aria-labelledby={id ? `${id}-h` : undefined}>
      <div className="border-b border-titanium-200 px-5 py-4">
        <h2 id={id ? `${id}-h` : undefined} className="text-[0.95rem] font-semibold text-graphite-950">
          {title}
        </h2>
        {description ? <p className="adm-help mt-0.5 !text-[0.8rem]">{description}</p> : null}
      </div>
      <div className="space-y-5 p-5">{children}</div>
    </section>
  )
}
