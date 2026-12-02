'use client'

import { useState } from 'react'
import { deleteArticleCategoryAction, saveArticleCategoryAction } from '@/lib/actions/admin/articles'
import { PlusIcon } from '@/components/icons'
import { slugify } from '@/lib/utils'
import { ActionMessage, ConfirmButton, useActionRunner } from '../editor-kit'
import { TextInput } from '../fields'
import { ReorderButtons } from '../reorder-buttons'

type Row = { id: number; slug: string; nameEn: string; nameTh: string; count: number }

export function ArticleCategoryManager({ rows }: { rows: Row[] }) {
  return (
    <div className="space-y-4">
      <ol className="space-y-3">
        {rows.map((r, i) => (
          <li key={r.id}>
            <CategoryRow row={r} first={i === 0} last={i === rows.length - 1} />
          </li>
        ))}
      </ol>
      <NewCategory />
    </div>
  )
}

function CategoryRow({ row, first, last }: { row: Row; first: boolean; last: boolean }) {
  const [v, setV] = useState({ slug: row.slug, nameEn: row.nameEn, nameTh: row.nameTh })
  const { pending, result, run, errors } = useActionRunner()
  const dirty = v.slug !== row.slug || v.nameEn !== row.nameEn || v.nameTh !== row.nameTh
  return (
    <div className="adm-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">
          {row.nameEn} <span className="font-normal text-titanium-600">· {row.count} article{row.count === 1 ? '' : 's'}</span>
        </p>
        <ReorderButtons kind="articleCategory" id={row.id} label={row.nameEn} first={first} last={last} />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <TextInput label="Name · EN" value={v.nameEn} onChange={(x) => setV({ ...v, nameEn: x })} error={errors.nameEn} required max={80} />
        <TextInput label="Name · TH" value={v.nameTh} onChange={(x) => setV({ ...v, nameTh: x })} error={errors.nameTh} max={80} lang="th" />
        <TextInput label="URL slug" value={v.slug} onChange={(x) => setV({ ...v, slug: x.toLowerCase() })} error={errors.slug} required mono max={80} help={`/news?category=${v.slug}`} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className="adm-btn adm-btn-dark adm-btn-sm" disabled={pending || !dirty} onClick={() => run(() => saveArticleCategoryAction(row.id, v))}>
          Save
        </button>
        <ConfirmButton
          label="Delete"
          size="sm"
          confirmLabel="Delete category"
          question={row.count ? `${row.count} article${row.count === 1 ? '' : 's'} will become uncategorised.` : 'Delete this category?'}
          disabled={pending}
          onConfirm={() => run(() => deleteArticleCategoryAction(row.id))}
        />
        <ActionMessage result={result} />
      </div>
    </div>
  )
}

function NewCategory() {
  const [v, setV] = useState({ slug: '', nameEn: '', nameTh: '' })
  const [slugTouched, setSlugTouched] = useState(false)
  const { pending, result, run, errors } = useActionRunner()
  return (
    <form
      className="adm-card border-dashed p-4"
      onSubmit={(e) => {
        e.preventDefault()
        run(() => saveArticleCategoryAction(null, v), {
          onSuccess: () => {
            setV({ slug: '', nameEn: '', nameTh: '' })
            setSlugTouched(false)
          },
        })
      }}
    >
      <p className="mb-3 text-sm font-semibold">Add a news category</p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <TextInput label="Name · EN" value={v.nameEn} onChange={(x) => setV({ ...v, nameEn: x, ...(slugTouched ? {} : { slug: slugify(x) }) })} error={errors.nameEn} required max={80} />
        <TextInput label="Name · TH" value={v.nameTh} onChange={(x) => setV({ ...v, nameTh: x })} error={errors.nameTh} max={80} lang="th" />
        <TextInput
          label="URL slug"
          value={v.slug}
          onChange={(x) => {
            setSlugTouched(true)
            setV({ ...v, slug: x.toLowerCase() })
          }}
          error={errors.slug}
          required
          mono
          max={80}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm" disabled={pending}>
          <PlusIcon size={16} /> Add category
        </button>
        <ActionMessage result={result} />
      </div>
    </form>
  )
}
