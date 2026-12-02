'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { deleteProjectAction, saveProjectAction } from '@/lib/actions/admin/projects'
import { TrashIcon } from '@/components/icons'
import { slugify } from '@/lib/utils'
import { ConfirmButton, MediaIndexProvider, useActionRunner, useDirty, type MediaInfo } from '../editor-kit'
import { FormSection, LocalizedField, slugHelp, TextInput } from '../fields'
import { MediaField, MediaListField } from '../media-picker'
import { PublishPanel, type ContentStatus, type Intent } from '../publish-panel'
import { SeoSection } from '../seo-fields'

export type ProjectFormValue = {
  slug: string
  titleEn: string
  titleTh: string
  industryEn: string
  industryTh: string
  locationEn: string
  locationTh: string
  year: string
  summaryEn: string
  summaryTh: string
  challengeEn: string
  challengeTh: string
  solutionEn: string
  solutionTh: string
  outcomeEn: string
  outcomeTh: string
  coverImageId: number | null
  galleryIds: number[]
  seoTitleEn: string
  seoTitleTh: string
  seoDescriptionEn: string
  seoDescriptionTh: string
  noindex: boolean
}

export const EMPTY_PROJECT: ProjectFormValue = {
  slug: '',
  titleEn: '',
  titleTh: '',
  industryEn: '',
  industryTh: '',
  locationEn: '',
  locationTh: '',
  year: '',
  summaryEn: '',
  summaryTh: '',
  challengeEn: '',
  challengeTh: '',
  solutionEn: '',
  solutionTh: '',
  outcomeEn: '',
  outcomeTh: '',
  coverImageId: null,
  galleryIds: [],
  seoTitleEn: '',
  seoTitleTh: '',
  seoDescriptionEn: '',
  seoDescriptionTh: '',
  noindex: false,
}

type Props = { id: number | null; status: ContentStatus | null; initial: ProjectFormValue; media: MediaInfo[]; meta: { label: string; value: string }[] }

export function ProjectEditor(props: Props) {
  return (
    <MediaIndexProvider initial={props.media}>
      <Inner {...props} />
    </MediaIndexProvider>
  )
}

function Inner({ id, status, initial, meta }: Props) {
  const router = useRouter()
  const [v, setV] = useState(initial)
  const [slugTouched, setSlugTouched] = useState(id !== null)
  const { dirty, markSaved } = useDirty(v)
  const { pending, result, run, errors } = useActionRunner()
  const set = (patch: Partial<ProjectFormValue>) => setV((p) => ({ ...p, ...patch }))
  const submit = (intent: Intent) =>
    run(() => saveProjectAction(id, v, intent), {
      onSuccess: (r) => {
        markSaved()
        if (!id && r.data?.id) router.replace(`/admin/projects/${r.data.id}?created=1`)
      },
    })
  const pair = (label: string, field: 'industry' | 'location' | 'summary' | 'challenge' | 'solution' | 'outcome', opts: { max: number; multiline?: boolean; required?: boolean; rows?: number; help?: string }) => (
    <LocalizedField
      label={label}
      en={v[`${field}En`]}
      th={v[`${field}Th`]}
      onEn={(x) => set({ [`${field}En`]: x } as Partial<ProjectFormValue>)}
      onTh={(x) => set({ [`${field}Th`]: x } as Partial<ProjectFormValue>)}
      errorEn={errors[`${field}En`]}
      errorTh={errors[`${field}Th`]}
      {...opts}
    />
  )
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <FormSection title="Project" description="Reference projects are demonstration case studies. Keep the “fictional” wording in the summary.">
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
              help={slugHelp('/projects/', v.slug, initial.slug, status === 'published')}
            />
            <TextInput label="Year" value={v.year} onChange={(x) => set({ year: x.replace(/[^0-9]/g, '').slice(0, 4) })} error={errors.year} inputMode="numeric" />
          </div>
          {pair('Industry', 'industry', { max: 80, required: true })}
          {pair('Location', 'location', { max: 120 })}
          {pair('Summary', 'summary', { max: 500, multiline: true, rows: 3 })}
          <MediaField label="Cover image" value={v.coverImageId} onChange={(x) => set({ coverImageId: x })} error={errors.coverImageId} required help="Required to publish." />
        </FormSection>
        <FormSection title="Case study">
          {pair('Challenge', 'challenge', { max: 4000, multiline: true, rows: 5 })}
          {pair('Solution', 'solution', { max: 4000, multiline: true, rows: 5 })}
          {pair('Outcome', 'outcome', { max: 4000, multiline: true, rows: 5 })}
        </FormSection>
        <FormSection title="Gallery">
          <MediaListField label="Additional images" value={v.galleryIds} onChange={(ids) => set({ galleryIds: ids })} error={errors.galleryIds} max={12} />
        </FormSection>
        <SeoSection value={v} onChange={set} errors={errors} fallback={{ nameEn: v.titleEn, nameTh: v.titleTh, textEn: v.summaryEn, textTh: v.summaryTh }} urlPath={`/projects/${v.slug}`} />
      </div>
      <div className="xl:sticky xl:top-6 xl:self-start">
        <PublishPanel
          status={status}
          isNew={id === null}
          pending={pending}
          dirty={dirty}
          onIntent={submit}
          result={result}
          previewHref={id ? `/en/preview/project/${id}` : null}
          liveHref={id && status === 'published' ? `/en/projects/${initial.slug}` : null}
          meta={meta}
          danger={
            id && status !== 'published' ? (
              <ConfirmButton
                label={<><TrashIcon size={16} /> Delete project</>}
                confirmLabel="Delete permanently"
                question="Delete this project?"
                size="sm"
                disabled={pending}
                onConfirm={() => run(() => deleteProjectAction(id), { onSuccess: () => router.replace('/admin/projects?deleted=1'), refresh: false })}
              />
            ) : id ? (
              <p className="adm-help">To delete this project, unpublish or archive it first.</p>
            ) : null
          }
        />
      </div>
    </div>
  )
}
