'use client'

import { EyeIcon, ExternalIcon } from '@/components/icons'
import type { ActionResult } from '@/lib/actions/admin/shared'
import { ActionMessage } from './editor-kit'
import { StatusBadge } from './ui'

export type ContentStatus = 'draft' | 'published' | 'unpublished' | 'archived'
export type Intent = 'save' | 'publish' | 'unpublish' | 'archive' | 'draft'

const VISIBILITY: Record<ContentStatus, string> = {
  draft: 'Not visible on the website. Only signed-in users can preview it.',
  published: 'Visible on the public website.',
  unpublished: 'Taken offline. Visitors get a "not found" page; it can be published again.',
  archived: 'Archived and hidden from the website. Restore it to draft to work on it again.',
}

/**
 * Status and publishing controls shared by all content editors.
 * The buttons send an intent; the server decides the resulting status and validates
 * the stricter publishing rules (e.g. a product needs an image and a category to be published).
 *
 * Two models: "direct" content (products, news …) is live as soon as a published item is saved;
 * "workingCopy" content (CMS pages) keeps saved edits private until they are published.
 */
export function PublishPanel({
  status,
  isNew,
  pending,
  dirty,
  onIntent,
  result,
  previewHref,
  liveHref,
  meta,
  danger,
  allowUnpublish = true,
  note,
  hasUnpublishedChanges,
  model = 'direct',
  allowArchive = true,
}: {
  status: ContentStatus | null
  isNew: boolean
  pending: boolean
  dirty: boolean
  onIntent: (intent: Intent) => void
  result: ActionResult<unknown> | null
  previewHref?: string | null
  liveHref?: string | null
  meta?: { label: string; value: React.ReactNode }[]
  danger?: React.ReactNode
  allowUnpublish?: boolean
  note?: React.ReactNode
  hasUnpublishedChanges?: boolean
  model?: 'direct' | 'workingCopy'
  allowArchive?: boolean
}) {
  const s = status ?? 'draft'
  const btn = (intent: Intent, label: string, variant: 'primary' | 'dark' | 'secondary' | 'ghost' = 'secondary') => (
    <button
      key={intent + label}
      type="button"
      className={`adm-btn adm-btn-${variant} w-full`}
      disabled={pending}
      onClick={() => onIntent(intent)}
      data-intent={intent}
    >
      {pending ? 'Working…' : label}
    </button>
  )

  const archive = allowArchive ? [btn('archive', 'Archive', 'ghost')] : []
  const unpublish = allowUnpublish ? [btn('unpublish', 'Unpublish', 'secondary')] : []
  let primary: React.ReactNode[] = []
  let secondary: React.ReactNode[] = []
  if (isNew) {
    primary = [btn('save', 'Save as draft', 'dark'), btn('publish', 'Publish', 'primary')]
  } else if (s === 'draft') {
    primary = [btn('save', 'Save draft', 'dark'), btn('publish', 'Publish', 'primary')]
    secondary = archive
  } else if (s === 'published') {
    primary = model === 'workingCopy' ? [btn('save', 'Save changes', 'dark'), btn('publish', 'Publish changes', 'primary')] : [btn('save', 'Save and update website', 'primary')]
    secondary = [...unpublish, ...archive]
  } else if (s === 'unpublished') {
    primary = [btn('save', 'Save', 'dark'), btn('publish', 'Publish again', 'primary')]
    secondary = [btn('draft', 'Move to draft', 'secondary'), ...archive]
  } else {
    primary = [btn('save', 'Save', 'dark'), btn('draft', 'Restore to draft', 'secondary')]
    secondary = [btn('publish', 'Publish', 'ghost')]
  }

  return (
    <aside aria-label="Publishing" className="adm-card">
      <div className="border-b border-titanium-200 px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[0.95rem] font-semibold">Publishing</h2>
          {isNew ? <span className="font-mono text-[0.7rem] uppercase tracking-[0.1em] text-titanium-600">Not saved yet</span> : <StatusBadge status={s} />}
        </div>
        <p className="adm-help mt-2">{isNew ? 'New items are saved as drafts unless you publish them.' : VISIBILITY[s]}</p>
        {hasUnpublishedChanges && s === 'published' ? (
          <p className="mt-2 border-l-2 border-signal-amber pl-2 text-[0.8rem] text-graphite-900">Saved changes are not live yet. Publish to update the website.</p>
        ) : null}
        {note}
      </div>
      <div className="space-y-2 px-5 py-4">
        {primary}
        {dirty && !pending ? (
          <p className="text-[0.78rem] font-medium text-signal-amber" role="status">
            You have unsaved changes.
          </p>
        ) : null}
        <ActionMessage result={result} className="pt-1" />
      </div>
      {previewHref || liveHref ? (
        <div className="flex flex-wrap gap-2 border-t border-titanium-200 px-5 py-3">
          {previewHref ? (
            <a href={previewHref} target="_blank" rel="noopener" className="adm-btn adm-btn-secondary adm-btn-sm">
              <EyeIcon size={15} />
              Preview{dirty ? ' (saved version)' : ''}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : null}
          {liveHref ? (
            <a href={liveHref} target="_blank" rel="noopener" className="adm-btn adm-btn-ghost adm-btn-sm">
              <ExternalIcon size={15} />
              View on website
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : null}
        </div>
      ) : null}
      {secondary.length ? <div className="grid grid-cols-2 gap-2 border-t border-titanium-200 px-5 py-3">{secondary}</div> : null}
      {meta && meta.length ? (
        <dl className="space-y-1.5 border-t border-titanium-200 px-5 py-4 text-[0.8rem]">
          {meta.map((m) => (
            <div key={m.label} className="flex justify-between gap-3">
              <dt className="text-titanium-600">{m.label}</dt>
              <dd className="text-right text-graphite-900">{m.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {danger ? <div className="border-t border-titanium-200 px-5 py-4">{danger}</div> : null}
    </aside>
  )
}
