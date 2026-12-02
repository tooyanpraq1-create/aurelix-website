'use client'

import { useId, useState } from 'react'
import { MoveDownIcon, MoveUpIcon, PlusIcon, TrashIcon } from '@/components/icons'
import { cx } from '@/lib/utils'
import { move } from './editor-kit'
import type { AnyStatus } from './ui'

export type PickOption = { id: number; label: string; meta?: string; status?: AnyStatus }

/**
 * Ordered multi-select for related records (featured products, categories, projects, related products).
 * Uses a native <select> to add items and explicit buttons to reorder — fully keyboard accessible.
 */
export function ItemPicker({
  label,
  value,
  onChange,
  options,
  help,
  error,
  max = 24,
  emptyText = 'Nothing selected.',
}: {
  label: string
  value: number[]
  onChange: (ids: number[]) => void
  options: PickOption[]
  help?: React.ReactNode
  error?: string
  max?: number
  emptyText?: string
}) {
  const id = useId()
  const [pending, setPending] = useState('')
  const byId = new Map(options.map((o) => [o.id, o]))
  const available = options.filter((o) => !value.includes(o.id))

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <p id={`${id}-label`} className="adm-label">
          {label}
        </p>
        <span className="font-mono text-[0.7rem] text-titanium-600">
          {value.length}/{max}
        </span>
      </div>
      {value.length === 0 ? (
        <p className={cx('border border-dashed bg-white px-4 py-3 text-sm text-titanium-600', error ? 'border-signal-red' : 'border-titanium-300')}>{emptyText}</p>
      ) : (
        <ol className="divide-y divide-titanium-100 border border-titanium-200 bg-white">
          {value.map((vid, i) => {
            const o = byId.get(vid)
            return (
              <li key={vid} className="flex items-center gap-2 py-1.5 pl-3 pr-1.5">
                <span className="w-5 font-mono text-[0.72rem] text-titanium-600">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{o?.label ?? `Removed item #${vid}`}</span>
                  {o?.meta || (o?.status && o.status !== 'published') ? (
                    <span className="block truncate font-mono text-[0.7rem] text-titanium-600">
                      {o?.meta}
                      {o?.status && o.status !== 'published' ? `${o.meta ? ' · ' : ''}${o.status.toUpperCase()} — hidden on the website until published` : ''}
                    </span>
                  ) : null}
                </span>
                <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={i === 0} onClick={() => onChange(move(value, i, -1))}>
                  <MoveUpIcon size={16} />
                  <span className="sr-only">Move {o?.label ?? 'item'} up</span>
                </button>
                <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={i === value.length - 1} onClick={() => onChange(move(value, i, 1))}>
                  <MoveDownIcon size={16} />
                  <span className="sr-only">Move {o?.label ?? 'item'} down</span>
                </button>
                <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon text-signal-red" onClick={() => onChange(value.filter((v) => v !== vid))}>
                  <TrashIcon size={16} />
                  <span className="sr-only">Remove {o?.label ?? 'item'}</span>
                </button>
              </li>
            )
          })}
        </ol>
      )}
      <div className="mt-2 flex gap-2">
        <label htmlFor={`${id}-add`} className="sr-only">
          Add to {label}
        </label>
        <select id={`${id}-add`} className="adm-input flex-1" value={pending} onChange={(e) => setPending(e.target.value)} disabled={value.length >= max || available.length === 0}>
          <option value="">{available.length === 0 ? 'All items are already selected' : `Choose an item to add…`}</option>
          {available.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
              {o.meta ? ` — ${o.meta}` : ''}
              {o.status && o.status !== 'published' ? ` (${o.status})` : ''}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="adm-btn adm-btn-secondary"
          disabled={!pending || value.length >= max}
          onClick={() => {
            const n = Number(pending)
            if (n && !value.includes(n)) onChange([...value, n])
            setPending('')
          }}
        >
          <PlusIcon size={16} />
          Add
        </button>
      </div>
      {help ? <p className="adm-help mt-1.5">{help}</p> : null}
      {error ? <p className="adm-error mt-1.5">{error}</p> : null}
    </div>
  )
}
