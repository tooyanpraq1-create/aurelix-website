'use client'

import { useId, useRef, useState } from 'react'
import { uploadMediaAction } from '@/lib/actions/admin/media'
import { PlusIcon } from '@/components/icons'
import { cx } from '@/lib/utils'
import { ActionMessage, useActionRunner } from '../editor-kit'

/** Upload area for the media library: click to choose or drop files. Validation happens on the server. */
export function MediaUpload() {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const { pending, result, run } = useActionRunner()
  const send = (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return
    const fd = new FormData()
    fd.set('kind', 'auto')
    for (const f of Array.from(files)) fd.append('files', f)
    run(() => uploadMediaAction(fd), {
      onSuccess: () => {
        if (input.current) input.current.value = ''
      },
    })
  }
  return (
    <div
      className={cx('adm-card border-dashed p-5 transition-colors', over && 'border-blue-600 bg-blue-100/40')}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        send(e.dataTransfer.files)
      }}
    >
      <div className="flex flex-wrap items-center gap-4">
        <input ref={input} id={id} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,.pdf,.docx,.xlsx" className="sr-only" onChange={(e) => send(e.target.files)} />
        <label htmlFor={id} className={cx('adm-btn adm-btn-primary cursor-pointer', pending && 'pointer-events-none opacity-60')}>
          <PlusIcon size={16} />
          {pending ? 'Uploading…' : 'Upload files'}
        </label>
        <p className="text-sm text-titanium-600">
          or drop files here. Images: JPEG, PNG, WebP, AVIF up to 10 MB (converted to WebP, metadata removed). Documents: PDF, DOCX, XLSX up to 20 MB. Up to 10 files at a time.
        </p>
      </div>
      <div aria-live="polite">
        <ActionMessage result={result} className="mt-3" />
      </div>
    </div>
  )
}
