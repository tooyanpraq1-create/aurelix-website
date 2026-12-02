'use client'

import Image from 'next/image'
import { useCallback, useEffect, useId, useRef, useState, useTransition } from 'react'
import { listMediaAction } from '@/lib/actions/admin/media'
import { CloseIcon, FileIcon, ImageIcon, MoveDownIcon, MoveUpIcon, PlusIcon, SearchIcon, TrashIcon } from '@/components/icons'
import { formatLimit } from '@/lib/runtime-env'
import { cx, formatBytes } from '@/lib/utils'
import { move, useMediaIndex, type MediaInfo } from './editor-kit'
import { useAdminSite } from './site-context'
import { uploadFiles } from './upload-files'

/* ───────────── dialog ───────────── */

export function MediaPickerDialog({
  open,
  onClose,
  onSelect,
  kind,
  title,
  multiple,
  excludeIds = [],
}: {
  open: boolean
  onClose: () => void
  onSelect: (items: MediaInfo[]) => void
  kind: 'image' | 'document'
  title: string
  multiple?: boolean
  excludeIds?: number[]
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const index = useMediaIndex()
  const { uploadLimits } = useAdminSite()
  const headingId = useId()
  const [q, setQ] = useState('')
  const [items, setItems] = useState<MediaInfo[]>([])
  const [total, setTotal] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [selected, setSelected] = useState<number[]>([])
  const [loading, startLoading] = useTransition()
  const [uploading, startUpload] = useTransition()
  const fileRef = useRef<HTMLInputElement>(null)

  const load = useCallback(
    (query: string, offset: number) => {
      startLoading(async () => {
        const r = await listMediaAction({ kind, q: query, offset }).catch(() => null)
        if (!r || !r.ok) {
          setError(r?.message ?? 'The media library could not be loaded.')
          return
        }
        setError(null)
        setTotal(r.data!.total)
        setItems((prev) => (offset === 0 ? r.data!.items : [...prev, ...r.data!.items]))
        index.add(r.data!.items)
      })
    },
    [kind, index],
  )

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      setSelected([])
      setNotice(null)
      load('', 0)
    } else if (!open && d.open) {
      d.close()
    }
    // Only opening or closing the dialog should reset and reload it, not every change of the loader function.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const toggle = (id: number) => {
    if (!multiple) {
      setSelected([id])
      return
    }
    setSelected((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]))
  }

  const confirm = () => {
    const chosen = selected.map((id) => items.find((i) => i.id === id)).filter((v): v is MediaInfo => !!v)
    if (chosen.length) onSelect(chosen)
    onClose()
  }

  const upload = (files: FileList | null) => {
    if (!files || files.length === 0) return
    const list = Array.from(files)
    startUpload(async () => {
      const r = await uploadFiles(list, kind, uploadLimits)
      if (fileRef.current) fileRef.current.value = ''
      if (!r.ok) {
        setError(r.message)
        return
      }
      setError(null)
      setNotice(r.message)
      const uploaded = r.data!.items
      index.add(uploaded)
      setItems((prev) => [...uploaded, ...prev.filter((p) => !uploaded.some((u) => u.id === p.id))])
      setTotal((t) => t + uploaded.length)
      setSelected((prev) => (multiple ? [...prev, ...uploaded.map((u) => u.id)] : [uploaded[0]!.id]))
    })
  }

  const accept = kind === 'image' ? 'image/jpeg,image/png,image/webp,image/avif' : '.pdf,.docx,.xlsx,application/pdf'

  return (
    <dialog
      ref={ref}
      aria-labelledby={headingId}
      onClose={onClose}
      onCancel={onClose}
      className="m-auto h-[min(48rem,92vh)] w-[min(64rem,94vw)] max-w-none bg-white p-0 text-graphite-950 shadow-2xl backdrop:bg-graphite-950/60"
    >
      {open ? (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-titanium-200 px-5 py-4">
            <h2 id={headingId} className="text-lg font-semibold">
              {title}
            </h2>
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" onClick={onClose}>
              <CloseIcon size={20} />
              <span className="sr-only">Close</span>
            </button>
          </div>
          <div className="flex flex-wrap items-end gap-3 border-b border-titanium-200 px-5 py-3">
            <form
              role="search"
              className="flex min-w-[14rem] flex-1 items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                load(q, 0)
              }}
            >
              <div className="flex-1">
                <label htmlFor={`${headingId}-q`} className="adm-label mb-1.5">
                  Search the library
                </label>
                <input id={`${headingId}-q`} type="search" value={q} onChange={(e) => setQ(e.target.value)} className="adm-input" placeholder="File name, title or alt text" />
              </div>
              <button type="submit" className="adm-btn adm-btn-secondary">
                <SearchIcon size={16} />
                Search
              </button>
            </form>
            <div>
              <input ref={fileRef} id={`${headingId}-file`} type="file" accept={accept} multiple={multiple} className="sr-only" onChange={(e) => upload(e.target.files)} />
              <label htmlFor={`${headingId}-file`} className={cx('adm-btn adm-btn-dark cursor-pointer', uploading && 'pointer-events-none opacity-60')}>
                <PlusIcon size={16} />
                {uploading ? 'Uploading…' : kind === 'image' ? 'Upload image' : 'Upload document'}
              </label>
            </div>
          </div>
          <div className="px-5 pt-3" aria-live="polite">
            {error ? <p className="adm-error">{error}</p> : null}
            {notice ? <p className="text-sm text-signal-green">{notice}</p> : null}
            <p className="adm-help">
              {kind === 'image'
                ? `JPEG, PNG, WebP or AVIF up to ${formatLimit(uploadLimits.imageBytes)}. Images are converted to WebP and metadata (EXIF/GPS) is removed.`
                : `PDF, Word (.docx) or Excel (.xlsx) up to ${formatLimit(uploadLimits.documentBytes)}. Macro-enabled files are refused.`}
            </p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {items.length === 0 && !loading ? (
              <p className="py-10 text-center text-sm text-titanium-600">{q ? 'No files match your search.' : 'The library is empty. Upload a file to get started.'}</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" aria-label="Files">
                {items.map((m) => {
                  const isSelected = selected.includes(m.id)
                  const excluded = excludeIds.includes(m.id)
                  return (
                    <li key={m.id}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        disabled={excluded}
                        onClick={() => toggle(m.id)}
                        onDoubleClick={() => {
                          if (!multiple && !excluded) {
                            onSelect([m])
                            onClose()
                          }
                        }}
                        className={cx(
                          'group block w-full border-2 bg-white text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                          isSelected ? 'border-blue-600' : 'border-transparent hover:border-titanium-300',
                        )}
                      >
                        <span className="relative block aspect-[4/3] bg-titanium-100">
                          {m.kind === 'image' ? (
                            <Image src={m.url} alt="" fill sizes="200px" quality={70} className="object-cover" />
                          ) : (
                            <span className="flex h-full items-center justify-center text-titanium-500">
                              <FileIcon size={36} />
                            </span>
                          )}
                          {isSelected ? <span className="absolute right-1.5 top-1.5 bg-blue-600 px-1.5 py-0.5 font-mono text-[0.6875rem] font-semibold text-white">SELECTED</span> : null}
                        </span>
                        <span className="block truncate px-1.5 pt-1.5 text-[0.8rem] font-medium">{m.title || m.fileName}</span>
                        <span className="block truncate px-1.5 pb-1.5 font-mono text-[0.6875rem] text-titanium-600">
                          {m.width ? `${m.width}×${m.height} · ` : ''}
                          {formatBytes(m.sizeBytes)}
                          {excluded ? ' · already added' : ''}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            {items.length < total ? (
              <div className="mt-4 text-center">
                <button type="button" className="adm-btn adm-btn-secondary" disabled={loading} onClick={() => load(q, items.length)}>
                  {loading ? 'Loading…' : `Load more (${total - items.length})`}
                </button>
              </div>
            ) : null}
            {loading && items.length === 0 ? <p className="py-10 text-center text-sm text-titanium-600">Loading…</p> : null}
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-titanium-200 px-5 py-3">
            <p className="text-sm text-titanium-600">{selected.length ? `${selected.length} selected` : multiple ? 'Select one or more files' : 'Select a file'}</p>
            <div className="flex gap-2">
              <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="button" className="adm-btn adm-btn-primary" disabled={selected.length === 0} onClick={confirm}>
                {multiple ? 'Add selected' : 'Use selected file'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  )
}

/* ───────────── single media field ───────────── */

export function MediaField({
  label,
  value,
  onChange,
  kind = 'image',
  help,
  error,
  required,
}: {
  label: string
  value: number | null
  onChange: (id: number | null) => void
  kind?: 'image' | 'document'
  help?: React.ReactNode
  error?: string
  required?: boolean
}) {
  const index = useMediaIndex()
  const [open, setOpen] = useState(false)
  const id = useId()
  const m = index.get(value)
  return (
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={error ? `${id}-error` : help ? `${id}-help` : undefined}>
      <p id={`${id}-label`} className="adm-label mb-1.5">
        {label}
        {required ? (
          <span className="ml-0.5 text-signal-red" aria-hidden="true">
            *
          </span>
        ) : null}
        {required ? <span className="sr-only"> (required)</span> : null}
      </p>
      <div className={cx('flex items-center gap-4 border bg-white p-3', error ? 'border-signal-red' : 'border-titanium-300')}>
        <span className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden bg-titanium-100 text-titanium-500">
          {m && m.kind === 'image' ? <Image src={m.url} alt="" fill sizes="160px" quality={70} className="object-cover" /> : kind === 'image' ? <ImageIcon size={28} /> : <FileIcon size={28} />}
        </span>
        <div className="min-w-0 flex-1">
          {m ? (
            <>
              <p className="truncate text-sm font-medium">{m.title || m.fileName}</p>
              <p className="truncate font-mono text-[0.7rem] text-titanium-600">
                {m.fileName}
                {m.width ? ` · ${m.width}×${m.height}` : ''}
              </p>
              {m.kind === 'image' && !m.altEn ? <p className="mt-0.5 text-[0.75rem] text-signal-amber">No alternative text yet — add it in the media library.</p> : null}
            </>
          ) : (
            <p className="text-sm text-titanium-600">{value ? `File #${value}` : 'No file selected'}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm" onClick={() => setOpen(true)}>
              {value ? 'Change' : kind === 'image' ? 'Choose image' : 'Choose document'}
            </button>
            {value ? (
              <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => onChange(null)}>
                Remove
              </button>
            ) : null}
          </div>
        </div>
      </div>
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
      <MediaPickerDialog open={open} onClose={() => setOpen(false)} kind={kind} title={label} onSelect={(items) => onChange(items[0]?.id ?? null)} />
    </div>
  )
}

/* ───────────── ordered list of images ───────────── */

export function MediaListField({
  label,
  value,
  onChange,
  help,
  error,
  max = 12,
}: {
  label: string
  value: number[]
  onChange: (ids: number[]) => void
  help?: React.ReactNode
  error?: string
  max?: number
}) {
  const index = useMediaIndex()
  const [open, setOpen] = useState(false)
  const id = useId()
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
        <p className={cx('border border-dashed bg-white px-4 py-6 text-center text-sm text-titanium-600', error ? 'border-signal-red' : 'border-titanium-300')}>No images yet.</p>
      ) : (
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {value.map((mid, i) => {
            const m = index.get(mid)
            return (
              <li key={mid} className="border border-titanium-200 bg-white">
                <span className="relative block aspect-[4/3] bg-titanium-100">
                  {m ? <Image src={m.url} alt="" fill sizes="240px" quality={70} className="object-cover" /> : null}
                  {i === 0 ? <span className="absolute left-1.5 top-1.5 bg-graphite-950 px-1.5 py-0.5 font-mono text-[0.6875rem] font-semibold text-white">MAIN</span> : null}
                </span>
                <p className="truncate px-2 pt-1.5 text-[0.78rem]" title={m?.fileName}>
                  {m?.title || m?.fileName || `File #${mid}`}
                </p>
                <div className="flex items-center gap-1 px-1 pb-1">
                  <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={i === 0} onClick={() => onChange(move(value, i, -1))}>
                    <MoveUpIcon size={16} />
                    <span className="sr-only">Move image {i + 1} earlier</span>
                  </button>
                  <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={i === value.length - 1} onClick={() => onChange(move(value, i, 1))}>
                    <MoveDownIcon size={16} />
                    <span className="sr-only">Move image {i + 1} later</span>
                  </button>
                  <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon ml-auto text-signal-red" onClick={() => onChange(value.filter((v) => v !== mid))}>
                    <TrashIcon size={16} />
                    <span className="sr-only">Remove image {i + 1}</span>
                  </button>
                </div>
              </li>
            )
          })}
        </ol>
      )}
      <div className="mt-3">
        <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm" disabled={value.length >= max} onClick={() => setOpen(true)}>
          <PlusIcon size={16} />
          Add images
        </button>
      </div>
      {help ? <p className="adm-help mt-1.5">{help}</p> : null}
      {error ? <p className="adm-error mt-1.5">{error}</p> : null}
      <MediaPickerDialog
        open={open}
        onClose={() => setOpen(false)}
        kind="image"
        multiple
        title={label}
        excludeIds={value}
        onSelect={(items) => onChange([...value, ...items.map((m) => m.id).filter((v) => !value.includes(v))].slice(0, max))}
      />
    </div>
  )
}
