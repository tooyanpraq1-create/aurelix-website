'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { deleteArticleAction, saveArticleAction } from '@/lib/actions/admin/articles'
import { TrashIcon } from '@/components/icons'
import { slugify } from '@/lib/utils'
import { ConfirmButton, MediaIndexProvider, useActionRunner, useDirty, type MediaInfo } from '../editor-kit'
import { FormSection, LocalizedField, SelectInput, slugHelp, TextInput } from '../fields'
import { MediaField } from '../media-picker'
import { PublishPanel, type ContentStatus, type Intent } from '../publish-panel'
import { SeoSection } from '../seo-fields'

export type ArticleFormValue = {
  slug: string
  categoryId: number | null
  titleEn: string
  titleTh: string
  excerptEn: string
  excerptTh: string
  bodyEn: string
  bodyTh: string
  featuredImageId: number | null
  ogImageId: number | null
  /** ISO string or '' */
  publishedAt: string
  seoTitleEn: string
  seoTitleTh: string
  seoDescriptionEn: string
  seoDescriptionTh: string
  noindex: boolean
}

export const EMPTY_ARTICLE: ArticleFormValue = {
  slug: '',
  categoryId: null,
  titleEn: '',
  titleTh: '',
  excerptEn: '',
  excerptTh: '',
  bodyEn: '',
  bodyTh: '',
  featuredImageId: null,
  ogImageId: null,
  publishedAt: '',
  seoTitleEn: '',
  seoTitleTh: '',
  seoDescriptionEn: '',
  seoDescriptionTh: '',
  noindex: false,
}

/** ISO → value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(iso: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

type Props = {
  id: number | null
  status: ContentStatus | null
  initial: ArticleFormValue
  categories: { id: number; name: string }[]
  media: MediaInfo[]
  meta: { label: string; value: string }[]
}

export function ArticleEditor(props: Props) {
  return (
    <MediaIndexProvider initial={props.media}>
      <Inner {...props} />
    </MediaIndexProvider>
  )
}

function Inner({ id, status, initial, categories, meta }: Props) {
  const router = useRouter()
  const [v, setV] = useState(initial)
  const [slugTouched, setSlugTouched] = useState(id !== null)
  const { dirty, markSaved } = useDirty(v)
  const { pending, result, run, errors } = useActionRunner()
  const set = (patch: Partial<ArticleFormValue>) => setV((p) => ({ ...p, ...patch }))
  const submit = (intent: Intent) =>
    run(() => saveArticleAction(id, v, intent), {
      onSuccess: (r) => {
        markSaved()
        if (!id && r.data?.id) router.replace(`/admin/news/${r.data.id}?created=1`)
      },
    })
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <FormSection title="Article">
          <LocalizedField
            label="Title"
            en={v.titleEn}
            th={v.titleTh}
            onEn={(x) => set({ titleEn: x, ...(slugTouched ? {} : { slug: slugify(x) }) })}
            onTh={(x) => set({ titleTh: x })}
            errorEn={errors.titleEn}
            errorTh={errors.titleTh}
            required
            max={160}
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
              help={slugHelp('/news/', v.slug, initial.slug, status === 'published')}
            />
            <SelectInput
              label="News category"
              value={v.categoryId ? String(v.categoryId) : ''}
              onChange={(x) => set({ categoryId: x ? Number(x) : null })}
              error={errors.categoryId}
              options={[{ value: '', label: '— No category —' }, ...categories.map((c) => ({ value: String(c.id), label: c.name }))]}
              help={
                <Link href="/admin/news/categories" className="adm-link">
                  Manage news categories
                </Link>
              }
            />
            <TextInput
              label="Publication date"
              type="datetime-local"
              value={toLocalInput(v.publishedAt)}
              onChange={(x) => set({ publishedAt: x ? new Date(x).toISOString() : '' })}
              error={errors.publishedAt}
              help="Leave empty to use the moment you publish."
            />
          </div>
          <LocalizedField
            label="Excerpt"
            en={v.excerptEn}
            th={v.excerptTh}
            onEn={(x) => set({ excerptEn: x })}
            onTh={(x) => set({ excerptTh: x })}
            errorEn={errors.excerptEn}
            errorTh={errors.excerptTh}
            multiline
            rows={3}
            max={400}
            help="Shown on news cards and under the headline. Required to publish."
          />
          <MediaField label="Featured image" value={v.featuredImageId} onChange={(x) => set({ featuredImageId: x })} error={errors.featuredImageId} help="Landscape image used on cards and at the top of the article." />
        </FormSection>
        <FormSection title="Article text">
          <LocalizedField
            label="Body"
            en={v.bodyEn}
            th={v.bodyTh}
            onEn={(x) => set({ bodyEn: x })}
            onTh={(x) => set({ bodyTh: x })}
            errorEn={errors.bodyEn}
            errorTh={errors.bodyTh}
            markdown
            rows={16}
            max={50000}
            help="Required to publish."
          />
        </FormSection>
        <SeoSection value={v} onChange={set} errors={errors} fallback={{ nameEn: v.titleEn, nameTh: v.titleTh, textEn: v.excerptEn, textTh: v.excerptTh }} urlPath={`/news/${v.slug}`} ogImageId={v.ogImageId} onOgImage={(x) => set({ ogImageId: x })} />
      </div>
      <div className="xl:sticky xl:top-6 xl:self-start">
        <PublishPanel
          status={status}
          isNew={id === null}
          pending={pending}
          dirty={dirty}
          onIntent={submit}
          result={result}
          previewHref={id ? `/en/preview/article/${id}` : null}
          liveHref={id && status === 'published' ? `/en/news/${initial.slug}` : null}
          meta={meta}
          danger={
            id && status !== 'published' ? (
              <ConfirmButton
                label={<><TrashIcon size={16} /> Delete article</>}
                confirmLabel="Delete permanently"
                question="Delete this article?"
                size="sm"
                disabled={pending}
                onConfirm={() => run(() => deleteArticleAction(id), { onSuccess: () => router.replace('/admin/news?deleted=1'), refresh: false })}
              />
            ) : id ? (
              <p className="adm-help">To delete this article, unpublish or archive it first.</p>
            ) : null
          }
        />
      </div>
    </div>
  )
}
