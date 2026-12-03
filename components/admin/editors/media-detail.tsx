'use client'

import { useRouter } from 'next/navigation'
import { useId, useRef, useState } from 'react'
import { deleteMediaAction, replaceMediaAction, updateMediaAction } from '@/lib/actions/admin/media'
import { TrashIcon } from '@/components/icons'
import { formatLimit } from '@/lib/runtime-env'
import { ActionMessage, ConfirmButton, useActionRunner, useDirty } from '../editor-kit'
import { TextInput } from '../fields'
import { useAdminSite } from '../site-context'
import { tooLargeMessage } from '../upload-files'

type Meta = { fileName: string; title: string; altEn: string; altTh: string }

export function MediaMetaForm({ id, kind, initial }: { id: number; kind: 'image' | 'document'; initial: Meta }) {
  const [v, setV] = useState(initial)
  const { dirty, markSaved } = useDirty(v)
  const { pending, result, run, errors } = useActionRunner()
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        run(() => updateMediaAction(id, v), { onSuccess: () => markSaved() })
      }}
    >
      <TextInput label="Download file name" value={v.fileName} onChange={(x) => setV({ ...v, fileName: x })} error={errors.fileName} required max={120} mono help="Used when visitors download the file." />
      <TextInput label="Title" value={v.title} onChange={(x) => setV({ ...v, title: x })} error={errors.title} max={160} help="Internal name shown in the library." />
      {kind === 'image' ? (
        <>
          <TextInput
            label="Alternative text · EN"
            value={v.altEn}
            onChange={(x) => setV({ ...v, altEn: x })}
            error={errors.altEn}
            max={250}
            help="Describe what the image shows for people who cannot see it. Leave empty only for purely decorative images."
          />
          <TextInput label="Alternative text · TH" value={v.altTh} onChange={(x) => setV({ ...v, altTh: x })} error={errors.altTh} max={250} lang="th" />
        </>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="adm-btn adm-btn-dark" disabled={pending}>
          {pending ? 'Saving…' : 'Save details'}
        </button>
        {dirty ? <span className="text-[0.8rem] font-medium text-signal-amber">Unsaved changes</span> : null}
      </div>
      <ActionMessage result={result} />
    </form>
  )
}

export function MediaReplace({ id, kind }: { id: number; kind: 'image' | 'document' }) {
  const inputId = useId()
  const ref = useRef<HTMLInputElement>(null)
  const { uploadLimits } = useAdminSite()
  const { pending, result, setResult, run } = useActionRunner()
  return (
    <div>
      <input
        ref={ref}
        id={inputId}
        type="file"
        className="sr-only"
        accept={kind === 'image' ? 'image/jpeg,image/png,image/webp,image/avif' : '.pdf,.docx,.xlsx'}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (!f) return
          const tooLarge = tooLargeMessage(f, kind, uploadLimits)
          if (tooLarge) {
            setResult({ ok: false, code: 'INVALID', message: tooLarge })
            if (ref.current) ref.current.value = ''
            return
          }
          const fd = new FormData()
          fd.set('file', f)
          run(() => replaceMediaAction(id, fd), { onSuccess: () => ref.current && (ref.current.value = '') })
        }}
      />
      <label htmlFor={inputId} className={`adm-btn adm-btn-secondary cursor-pointer ${pending ? 'pointer-events-none opacity-60' : ''}`}>
        {pending ? 'Replacing…' : kind === 'image' ? 'Replace image…' : 'Replace document…'}
      </label>
      <p className="adm-help mt-1.5">
        Keeps all places that use this file; they show the new version immediately. Up to {formatLimit(kind === 'image' ? uploadLimits.imageBytes : uploadLimits.documentBytes)}.
      </p>
      <ActionMessage result={result} className="mt-2" />
    </div>
  )
}

export function MediaDelete({ id, usageCount }: { id: number; usageCount: number }) {
  const router = useRouter()
  const { pending, result, run } = useActionRunner()
  if (usageCount > 0) return <p className="adm-help">This file is in use, so it cannot be deleted. Remove it from the content listed above first.</p>
  return (
    <div>
      <ConfirmButton
        label={<><TrashIcon size={16} /> Delete file</>}
        confirmLabel="Delete permanently"
        question="Delete this file? This cannot be undone."
        size="sm"
        disabled={pending}
        onConfirm={() => run(() => deleteMediaAction(id), { onSuccess: () => router.replace('/admin/media?deleted=1'), refresh: false })}
      />
      <ActionMessage result={result} className="mt-2" />
    </div>
  )
}
