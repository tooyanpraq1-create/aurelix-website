'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { addInquiryNoteAction, deleteInquiryAction, markInquiryReadAction, setInquiryStatusAction } from '@/lib/actions/admin/inquiries'
import { TrashIcon } from '@/components/icons'
import { ActionMessage, ConfirmButton, useActionRunner } from '../editor-kit'
import { TextArea } from '../fields'

export function MarkReadOnView({ id, isNew }: { id: number; isNew: boolean }) {
  const router = useRouter()
  const done = useRef(false)
  useEffect(() => {
    if (!isNew || done.current) return
    done.current = true
    markInquiryReadAction(id)
      .then((r) => {
        if (r.ok) router.refresh()
      })
      .catch(() => {})
  }, [id, isNew, router])
  return null
}

export function InquiryStatusControls({ id, status }: { id: number; status: 'new' | 'read' | 'closed' }) {
  const { pending, result, run } = useActionRunner()
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status !== 'closed' ? (
          <button type="button" className="adm-btn adm-btn-dark" disabled={pending} onClick={() => run(() => setInquiryStatusAction(id, 'closed'))}>
            Close inquiry
          </button>
        ) : (
          <button type="button" className="adm-btn adm-btn-dark" disabled={pending} onClick={() => run(() => setInquiryStatusAction(id, 'read'))}>
            Reopen
          </button>
        )}
        {status !== 'new' ? (
          <button type="button" className="adm-btn adm-btn-secondary" disabled={pending} onClick={() => run(() => setInquiryStatusAction(id, 'new'))}>
            Mark as new
          </button>
        ) : (
          <button type="button" className="adm-btn adm-btn-secondary" disabled={pending} onClick={() => run(() => setInquiryStatusAction(id, 'read'))}>
            Mark as read
          </button>
        )}
      </div>
      <ActionMessage result={result} />
    </div>
  )
}

export function InquiryNoteForm({ id }: { id: number }) {
  const [body, setBody] = useState('')
  const { pending, result, run, errors } = useActionRunner()
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        run(() => addInquiryNoteAction(id, { body }), { onSuccess: () => setBody('') })
      }}
    >
      <TextArea label="Add an internal note" value={body} onChange={setBody} error={errors.body} rows={3} max={4000} help="Notes are only visible in the admin, e.g. “Called back, sending quotation by email”." />
      <button type="submit" className="adm-btn adm-btn-secondary adm-btn-sm" disabled={pending || !body.trim()}>
        {pending ? 'Saving…' : 'Add note'}
      </button>
      <ActionMessage result={result} />
    </form>
  )
}

export function InquiryDelete({ id }: { id: number }) {
  const router = useRouter()
  const { pending, result, run } = useActionRunner()
  return (
    <div>
      <ConfirmButton
        size="sm"
        label={<><TrashIcon size={15} /> Delete inquiry</>}
        confirmLabel="Delete permanently"
        question="Delete this inquiry and its notes? This cannot be undone."
        disabled={pending}
        onConfirm={() => run(() => deleteInquiryAction(id), { onSuccess: () => router.replace('/admin/inquiries?deleted=1'), refresh: false })}
      />
      <p className="adm-help mt-1.5">Use for privacy requests. Administrators only.</p>
      <ActionMessage result={result} className="mt-2" />
    </div>
  )
}
