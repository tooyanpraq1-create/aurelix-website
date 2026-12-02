'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { deleteCategoryAction, saveCategoryAction } from '@/lib/actions/admin/categories'
import { TrashIcon } from '@/components/icons'
import { slugify } from '@/lib/utils'
import { ConfirmButton, MediaIndexProvider, useActionRunner, useDirty, type MediaInfo } from '../editor-kit'
import { FormSection, LocalizedField, slugHelp, TextInput } from '../fields'
import { MediaField } from '../media-picker'
import { PublishPanel, type ContentStatus, type Intent } from '../publish-panel'
import { SeoSection } from '../seo-fields'

export type CategoryFormValue = {
  slug: string
  nameEn: string
  nameTh: string
  descriptionEn: string
  descriptionTh: string
  imageMediaId: number | null
  seoTitleEn: string
  seoTitleTh: string
  seoDescriptionEn: string
  seoDescriptionTh: string
  noindex: boolean
}

export const EMPTY_CATEGORY: CategoryFormValue = {
  slug: '',
  nameEn: '',
  nameTh: '',
  descriptionEn: '',
  descriptionTh: '',
  imageMediaId: null,
  seoTitleEn: '',
  seoTitleTh: '',
  seoDescriptionEn: '',
  seoDescriptionTh: '',
  noindex: false,
}

type Props = {
  id: number | null
  status: ContentStatus | null
  initial: CategoryFormValue
  media: MediaInfo[]
  meta: { label: string; value: string }[]
  productCount: number
}

export function CategoryEditor(props: Props) {
  return (
    <MediaIndexProvider initial={props.media}>
      <Inner {...props} />
    </MediaIndexProvider>
  )
}

function Inner({ id, status, initial, meta, productCount }: Props) {
  const router = useRouter()
  const [v, setV] = useState(initial)
  const [slugTouched, setSlugTouched] = useState(id !== null)
  const { dirty, markSaved } = useDirty(v)
  const { pending, result, run, errors } = useActionRunner()
  const set = (patch: Partial<CategoryFormValue>) => setV((p) => ({ ...p, ...patch }))
  const submit = (intent: Intent) =>
    run(() => saveCategoryAction(id, v, intent), {
      onSuccess: (r) => {
        markSaved()
        if (!id && r.data?.id) router.replace(`/admin/categories/${r.data.id}?created=1`)
      },
    })
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <FormSection title="Category" description="Categories group products in the catalogue and get their own page at /products/category/…">
          <LocalizedField
            label="Name"
            en={v.nameEn}
            th={v.nameTh}
            onEn={(x) => set({ nameEn: x, ...(slugTouched ? {} : { slug: slugify(x) }) })}
            onTh={(x) => set({ nameTh: x })}
            errorEn={errors.nameEn}
            errorTh={errors.nameTh}
            required
            max={100}
          />
          <TextInput
            label="URL slug"
            value={v.slug}
            onChange={(x) => {
              setSlugTouched(true)
              set({ slug: x.toLowerCase() })
            }}
            error={errors.slug}
            required
            mono
            max={80}
            help={slugHelp('/products/category/', v.slug, initial.slug, status === 'published')}
            className="max-w-md"
          />
          <LocalizedField
            label="Description"
            en={v.descriptionEn}
            th={v.descriptionTh}
            onEn={(x) => set({ descriptionEn: x })}
            onTh={(x) => set({ descriptionTh: x })}
            errorEn={errors.descriptionEn}
            errorTh={errors.descriptionTh}
            multiline
            rows={4}
            max={1200}
          />
          <MediaField label="Category image" value={v.imageMediaId} onChange={(x) => set({ imageMediaId: x })} error={errors.imageMediaId} help="Used on category tiles and as the header image of the category page." />
        </FormSection>
        <SeoSection value={v} onChange={set} errors={errors} fallback={{ nameEn: v.nameEn, nameTh: v.nameTh, textEn: v.descriptionEn, textTh: v.descriptionTh }} urlPath={`/products/category/${v.slug}`} />
      </div>
      <div className="xl:sticky xl:top-6 xl:self-start">
        <PublishPanel
          status={status}
          isNew={id === null}
          pending={pending}
          dirty={dirty}
          onIntent={submit}
          result={result}
          liveHref={id && status === 'published' ? `/en/products/category/${initial.slug}` : null}
          meta={[...meta, ...(id ? [{ label: 'Products', value: String(productCount) }] : [])]}
          note={status === 'published' || id === null ? null : <p className="adm-help mt-2">Products in an unpublished category are hidden from the website.</p>}
          danger={
            id ? (
              productCount === 0 ? (
                <ConfirmButton
                  label={<><TrashIcon size={16} /> Delete category</>}
                  confirmLabel="Delete permanently"
                  question="Delete this category?"
                  size="sm"
                  disabled={pending}
                  onConfirm={() => run(() => deleteCategoryAction(id), { onSuccess: () => router.replace('/admin/categories?deleted=1'), refresh: false })}
                />
              ) : (
                <p className="adm-help">A category can be deleted once it has no products.</p>
              )
            ) : null
          }
        />
      </div>
    </div>
  )
}
