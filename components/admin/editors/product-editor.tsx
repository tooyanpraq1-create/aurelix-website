'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { deleteProductAction, saveProductAction } from '@/lib/actions/admin/products'
import { MoveDownIcon, MoveUpIcon, PlusIcon, TrashIcon } from '@/components/icons'
import { slugify } from '@/lib/utils'
import { ConfirmButton, MediaIndexProvider, move, newKey, useActionRunner, useDirty, type MediaInfo } from '../editor-kit'
import { FormSection, LocalizedField, SelectInput, slugHelp, TextInput } from '../fields'
import { ItemPicker, type PickOption } from '../item-picker'
import { MediaField, MediaListField } from '../media-picker'
import { PublishPanel, type ContentStatus, type Intent } from '../publish-panel'
import { SeoSection } from '../seo-fields'

export type SpecRow = { key: string; labelEn: string; labelTh: string; valueEn: string; valueTh: string }
export type DocRow = { key: string; mediaId: number | null; titleEn: string; titleTh: string }

export type ProductFormValue = {
  sku: string
  slug: string
  categoryId: number | null
  nameEn: string
  nameTh: string
  summaryEn: string
  summaryTh: string
  descriptionEn: string
  descriptionTh: string
  applicationsEn: string
  applicationsTh: string
  ogImageId: number | null
  imageIds: number[]
  specs: SpecRow[]
  documents: DocRow[]
  relatedIds: number[]
  seoTitleEn: string
  seoTitleTh: string
  seoDescriptionEn: string
  seoDescriptionTh: string
  noindex: boolean
}

export type ProductEditorProps = {
  id: number | null
  status: ContentStatus | null
  initial: ProductFormValue
  categories: PickOption[]
  products: PickOption[]
  media: MediaInfo[]
  meta: { label: string; value: string }[]
  liveHref: string | null
}

const SECTIONS = [
  ['basics', 'Basics'],
  ['images', 'Images'],
  ['description', 'Description'],
  ['specifications', 'Specifications'],
  ['documents', 'Documents'],
  ['related', 'Related'],
  ['seo', 'SEO'],
] as const

export function ProductEditor(props: ProductEditorProps) {
  return (
    <MediaIndexProvider initial={props.media}>
      <ProductEditorInner {...props} />
    </MediaIndexProvider>
  )
}

function ProductEditorInner({ id, status, initial, categories, products, meta, liveHref }: ProductEditorProps) {
  const router = useRouter()
  const [v, setV] = useState<ProductFormValue>(initial)
  const [slugTouched, setSlugTouched] = useState(id !== null)
  const { dirty, markSaved } = useDirty(v)
  const { pending, result, run, errors } = useActionRunner()
  const set = (patch: Partial<ProductFormValue>) => setV((prev) => ({ ...prev, ...patch }))

  const submit = (intent: Intent) => {
    const payload = { ...v, documents: v.documents.map((d) => ({ ...d, mediaId: d.mediaId ?? 0 })) }
    run(() => saveProductAction(id, payload, intent), {
      onSuccess: (r) => {
        markSaved()
        if (!id && r.data?.id) router.replace(`/admin/products/${r.data.id}?created=1`)
      },
    })
  }

  const remove = () => run(() => deleteProductAction(id!), { onSuccess: () => router.replace('/admin/products?deleted=1'), refresh: false })

  const relatedOptions = products.filter((p) => p.id !== id)

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <nav aria-label="Editor sections" className="adm-card sticky top-14 z-20 overflow-x-auto px-2 lg:top-0">
          <ul className="flex gap-1 py-1.5">
            {SECTIONS.map(([anchor, label]) => (
              <li key={anchor}>
                <a href={`#${anchor}`} className="block whitespace-nowrap px-3 py-1.5 text-[0.82rem] font-medium text-titanium-600 hover:bg-titanium-100 hover:text-graphite-950">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <FormSection id="basics" title="Basics" description="Identification and the short texts used on product cards.">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <TextInput label="SKU / model code" value={v.sku} onChange={(x) => set({ sku: x.toUpperCase() })} error={errors.sku} required max={40} mono help="Unique. Letters, numbers, - _ ." />
            <TextInput
              label="URL slug"
              value={v.slug}
              onChange={(x) => {
                setSlugTouched(true)
                set({ slug: x.toLowerCase() })
              }}
              error={errors.slug}
              required
              max={80}
              mono
              help={slugHelp('/products/', v.slug, initial.slug, status === 'published')}
            />
            <SelectInput
              label="Category"
              value={v.categoryId ? String(v.categoryId) : ''}
              onChange={(x) => set({ categoryId: x ? Number(x) : null })}
              error={errors.categoryId}
              options={[{ value: '', label: '— No category —' }, ...categories.map((c) => ({ value: String(c.id), label: c.status && c.status !== 'published' ? `${c.label} (${c.status})` : c.label }))]}
              help="Required to publish."
            />
          </div>
          <LocalizedField
            label="Product name"
            en={v.nameEn}
            th={v.nameTh}
            onEn={(x) => set({ nameEn: x, ...(slugTouched ? {} : { slug: slugify(x) }) })}
            onTh={(x) => set({ nameTh: x })}
            errorEn={errors.nameEn}
            errorTh={errors.nameTh}
            required
            max={140}
          />
          <LocalizedField
            label="Short summary"
            en={v.summaryEn}
            th={v.summaryTh}
            onEn={(x) => set({ summaryEn: x })}
            onTh={(x) => set({ summaryTh: x })}
            errorEn={errors.summaryEn}
            errorTh={errors.summaryTh}
            multiline
            rows={3}
            max={400}
            help="Shown on product cards and as the default search description. Required to publish."
          />
        </FormSection>

        <FormSection id="images" title="Images" description="The first image is the main image on cards and the product page. At least one image is required to publish.">
          <MediaListField label="Product images" value={v.imageIds} onChange={(ids) => set({ imageIds: ids })} error={errors.imageIds} max={12} />
        </FormSection>

        <FormSection id="description" title="Description and applications">
          <LocalizedField
            label="Overview"
            en={v.descriptionEn}
            th={v.descriptionTh}
            onEn={(x) => set({ descriptionEn: x })}
            onTh={(x) => set({ descriptionTh: x })}
            errorEn={errors.descriptionEn}
            errorTh={errors.descriptionTh}
            markdown
            max={20000}
          />
          <LocalizedField
            label="Applications"
            en={v.applicationsEn}
            th={v.applicationsTh}
            onEn={(x) => set({ applicationsEn: x })}
            onTh={(x) => set({ applicationsTh: x })}
            errorEn={errors.applicationsEn}
            errorTh={errors.applicationsTh}
            multiline
            rows={5}
            max={3000}
            help="One application per line."
          />
        </FormSection>

        <FormSection id="specifications" title="Technical specifications" description="Label and value pairs shown in the specification table. Thai values fall back to English when empty.">
          {v.specs.length === 0 ? <p className="text-sm text-titanium-600">No specification rows yet.</p> : null}
          <ol className="space-y-3">
            {v.specs.map((row, i) => {
              const upd = (patch: Partial<SpecRow>) => set({ specs: v.specs.map((r, j) => (j === i ? { ...r, ...patch } : r)) })
              return (
                <li key={row.key} className="border border-titanium-200 bg-titanium-50/60 p-3">
                  <fieldset>
                    <legend className="sr-only">Specification row {i + 1}</legend>
                    <RowTools index={i} count={v.specs.length} label={`specification row ${i + 1}`} title={`Row ${i + 1}`} onMove={(d) => set({ specs: move(v.specs, i, d) })} onRemove={() => set({ specs: v.specs.filter((_, j) => j !== i) })} />
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <TextInput label="Label · EN" value={row.labelEn} onChange={(x) => upd({ labelEn: x })} error={errors[`specs.${i}.labelEn`]} required max={80} />
                      <TextInput label="Label · TH" value={row.labelTh} onChange={(x) => upd({ labelTh: x })} error={errors[`specs.${i}.labelTh`]} max={80} lang="th" />
                      <TextInput label="Value · EN" value={row.valueEn} onChange={(x) => upd({ valueEn: x })} error={errors[`specs.${i}.valueEn`]} required max={200} />
                      <TextInput label="Value · TH" value={row.valueTh} onChange={(x) => upd({ valueTh: x })} error={errors[`specs.${i}.valueTh`]} max={200} lang="th" />
                    </div>
                  </fieldset>
                </li>
              )
            })}
          </ol>
          <button
            type="button"
            className="adm-btn adm-btn-secondary adm-btn-sm"
            disabled={v.specs.length >= 40}
            onClick={() => set({ specs: [...v.specs, { key: newKey('spec'), labelEn: '', labelTh: '', valueEn: '', valueTh: '' }] })}
          >
            <PlusIcon size={16} />
            Add specification row
          </button>
          {errors.specs ? <p className="adm-error">{errors.specs}</p> : null}
        </FormSection>

        <FormSection id="documents" title="Downloadable documents" description="Datasheets, manuals or drawings visitors can download from the product page.">
          {v.documents.length === 0 ? <p className="text-sm text-titanium-600">No documents yet.</p> : null}
          <ol className="space-y-3">
            {v.documents.map((row, i) => {
              const upd = (patch: Partial<DocRow>) => set({ documents: v.documents.map((r, j) => (j === i ? { ...r, ...patch } : r)) })
              return (
                <li key={row.key} className="border border-titanium-200 bg-titanium-50/60 p-3">
                  <RowTools index={i} count={v.documents.length} label={`document ${i + 1}`} title={`Document ${i + 1}`} onMove={(d) => set({ documents: move(v.documents, i, d) })} onRemove={() => set({ documents: v.documents.filter((_, j) => j !== i) })} />
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                    <MediaField label="File" kind="document" value={row.mediaId} onChange={(x) => upd({ mediaId: x })} error={errors[`documents.${i}.mediaId`]} required />
                    <div className="space-y-3">
                      <TextInput label="Title · EN" value={row.titleEn} onChange={(x) => upd({ titleEn: x })} error={errors[`documents.${i}.titleEn`]} required max={120} />
                      <TextInput label="Title · TH" value={row.titleTh} onChange={(x) => upd({ titleTh: x })} error={errors[`documents.${i}.titleTh`]} max={120} lang="th" />
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
          <button
            type="button"
            className="adm-btn adm-btn-secondary adm-btn-sm"
            disabled={v.documents.length >= 12}
            onClick={() => set({ documents: [...v.documents, { key: newKey('doc'), mediaId: null, titleEn: '', titleTh: '' }] })}
          >
            <PlusIcon size={16} />
            Add document
          </button>
        </FormSection>

        <FormSection id="related" title="Related products" description="Shown at the bottom of the product page. Unpublished products are skipped on the website.">
          <ItemPicker label="Related products" value={v.relatedIds} onChange={(ids) => set({ relatedIds: ids })} options={relatedOptions} error={errors.relatedIds} max={8} emptyText="No related products." />
        </FormSection>

        <SeoSection
          value={v}
          onChange={set}
          errors={errors}
          fallback={{ nameEn: v.nameEn, nameTh: v.nameTh, textEn: v.summaryEn, textTh: v.summaryTh, qualifier: v.sku }}
          urlPath={`/products/${v.slug}`}
          ogImageId={v.ogImageId}
          onOgImage={(x) => set({ ogImageId: x })}
        />
      </div>

      <div className="xl:sticky xl:top-6 xl:self-start">
        <PublishPanel
          status={status}
          isNew={id === null}
          pending={pending}
          dirty={dirty}
          onIntent={submit}
          result={result}
          previewHref={id ? `/en/preview/product/${id}` : null}
          liveHref={liveHref}
          meta={meta}
          danger={
            id && status !== 'published' ? (
              <ConfirmButton label={<><TrashIcon size={16} /> Delete product</>} confirmLabel="Delete permanently" question="Delete this product?" onConfirm={remove} disabled={pending} size="sm" />
            ) : id ? (
              <p className="adm-help">To delete this product, unpublish or archive it first.</p>
            ) : null
          }
        />
      </div>
    </div>
  )
}

export function RowTools({
  index,
  count,
  label,
  title,
  onMove,
  onRemove,
}: {
  index: number
  count: number
  label: string
  title?: string
  onMove: (delta: number) => void
  onRemove: () => void
}) {
  return (
    <div className="mb-2 flex items-center gap-1">
      {title ? <span className="mr-2 font-mono text-[0.72rem] uppercase tracking-[0.1em] text-titanium-600">{title}</span> : null}
      <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={index === 0} onClick={() => onMove(-1)}>
        <MoveUpIcon size={16} />
        <span className="sr-only">Move {label} up</span>
      </button>
      <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={index === count - 1} onClick={() => onMove(1)}>
        <MoveDownIcon size={16} />
        <span className="sr-only">Move {label} down</span>
      </button>
      <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm ml-auto text-signal-red" onClick={onRemove}>
        <TrashIcon size={15} />
        Remove<span className="sr-only"> {label}</span>
      </button>
    </div>
  )
}
