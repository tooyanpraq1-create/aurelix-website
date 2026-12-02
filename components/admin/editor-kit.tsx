'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import type { ActionResult } from '@/lib/actions/admin/shared'
import { AlertIcon, CheckIcon } from '@/components/icons'
import { cx } from '@/lib/utils'

/* ───────────── running Server Actions from editors ───────────── */

export function useActionRunner() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<ActionResult<unknown> | null>(null)

  const run = useCallback(
    <T,>(fn: () => Promise<ActionResult<T>>, opts?: { onSuccess?: (r: Extract<ActionResult<T>, { ok: true }>) => void; refresh?: boolean }) => {
      startTransition(async () => {
        let r: ActionResult<T>
        try {
          r = await fn()
        } catch {
          r = { ok: false, code: 'ERROR', message: 'The server could not be reached. Check your connection and try again — nothing was saved.' }
        }
        setResult(r as ActionResult<unknown>)
        if (r.ok) {
          opts?.onSuccess?.(r as Extract<ActionResult<T>, { ok: true }>)
          if (opts?.refresh !== false) router.refresh()
        }
      })
    },
    [router],
  )

  return { pending, result, setResult, run, errors: result && !result.ok ? (result.errors ?? {}) : {} }
}

/** Success / error message for an action. Errors are announced immediately (role="alert"). */
export function ActionMessage({ result, className }: { result: ActionResult<unknown> | null; className?: string }) {
  if (!result) return null
  if (result.ok) {
    return (
      <p role="status" className={cx('flex items-start gap-2 text-sm font-medium text-signal-green', className)}>
        <CheckIcon size={18} className="mt-px shrink-0" />
        {result.message}
      </p>
    )
  }
  const count = result.errors ? Object.keys(result.errors).length : 0
  return (
    <div role="alert" className={cx('flex items-start gap-2 text-sm text-signal-red', className)}>
      <AlertIcon size={18} className="mt-px shrink-0" />
      <div>
        <p className="font-medium">{result.message}</p>
        {count > 1 ? <p className="text-[0.8rem]">{count} fields need attention — they are marked in red below.</p> : null}
        {result.code === 'UNAUTHENTICATED' ? (
          <Link href="/admin/login" target="_blank" className="adm-link text-[0.8rem] font-semibold">
            Sign in again in a new tab
          </Link>
        ) : null}
      </div>
    </div>
  )
}

/* ───────────── unsaved changes ───────────── */

/** Tracks whether the editor state differs from the last saved state and warns before leaving the page. */
export function useDirty<T>(state: T) {
  const serialized = JSON.stringify(state)
  const [saved, setSaved] = useState(serialized)
  const dirty = serialized !== saved
  useEffect(() => {
    if (!dirty) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])
  const markSaved = useCallback(() => setSaved(serialized), [serialized])
  return { dirty, markSaved, markSavedValue: setSaved }
}

/* ───────────── two-step confirmation (no blocking browser dialogs) ───────────── */

export function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  disabled,
  tone = 'danger',
  className,
  size = 'md',
  question,
}: {
  label: React.ReactNode
  confirmLabel: string
  onConfirm: () => void
  disabled?: boolean
  tone?: 'danger' | 'secondary'
  className?: string
  size?: 'sm' | 'md'
  question?: string
}) {
  const [asking, setAsking] = useState(false)
  const confirmRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (asking) confirmRef.current?.focus()
  }, [asking])
  const sizeClass = size === 'sm' ? 'adm-btn-sm' : ''
  if (!asking) {
    return (
      <button type="button" className={cx('adm-btn', sizeClass, tone === 'danger' ? 'adm-btn-danger' : 'adm-btn-secondary', className)} disabled={disabled} onClick={() => setAsking(true)}>
        {label}
      </button>
    )
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2" role="group" aria-label={question ?? confirmLabel}>
      {question ? <span className="text-sm text-graphite-900">{question}</span> : null}
      <button
        ref={confirmRef}
        type="button"
        className={cx('adm-btn', sizeClass, tone === 'danger' ? 'adm-btn-danger-solid' : 'adm-btn-dark')}
        disabled={disabled}
        onClick={() => {
          setAsking(false)
          onConfirm()
        }}
      >
        {confirmLabel}
      </button>
      <button type="button" className={cx('adm-btn adm-btn-ghost', sizeClass)} onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  )
}

/* ───────────── media index shared by all media fields of an editor ───────────── */

export type MediaInfo = {
  id: number
  kind: 'image' | 'document'
  url: string
  fileName: string
  title: string
  altEn: string
  altTh: string
  width: number | null
  height: number | null
  sizeBytes: number
  mimeType: string
}

type MediaIndex = { get: (id: number | null | undefined) => MediaInfo | undefined; add: (items: MediaInfo[]) => void }
const MediaIndexContext = createContext<MediaIndex | null>(null)

export function MediaIndexProvider({ initial, children }: { initial: MediaInfo[]; children: React.ReactNode }) {
  const [map, setMap] = useState(() => new Map(initial.map((m) => [m.id, m])))
  const value = useMemo<MediaIndex>(
    () => ({
      get: (id) => (id ? map.get(id) : undefined),
      add: (items) =>
        setMap((prev) => {
          const next = new Map(prev)
          for (const it of items) next.set(it.id, it)
          return next
        }),
    }),
    [map],
  )
  return <MediaIndexContext.Provider value={value}>{children}</MediaIndexContext.Provider>
}

export function useMediaIndex(): MediaIndex {
  const ctx = useContext(MediaIndexContext)
  if (!ctx) throw new Error('useMediaIndex must be used inside <MediaIndexProvider>')
  return ctx
}

/* ───────────── list helpers ───────────── */

export function move<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta
  if (target < 0 || target >= list.length) return list
  const next = list.slice()
  const [item] = next.splice(index, 1)
  next.splice(target, 0, item!)
  return next
}

/** Generates stable client-side keys for list items that have no database id yet. */
let keySeq = 0
export function newKey(prefix = 'k') {
  keySeq += 1
  return `${prefix}-${Date.now().toString(36)}-${keySeq}`
}
