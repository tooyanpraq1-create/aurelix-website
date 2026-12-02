'use client'

import { useState } from 'react'
import { discardPageChangesAction, savePageAction } from '@/lib/actions/admin/pages'
import { ConfirmButton, MediaIndexProvider, useActionRunner, useDirty, type MediaInfo } from '../editor-kit'
import { FormSection, LocalizedField } from '../fields'
import { PublishPanel, type ContentStatus, type Intent } from '../publish-panel'
import { SectionList, type EditableSection, type PickerOptions } from '../section-editor'
import { SeoSection } from '../seo-fields'

export type PageMetaValue = {
  titleEn: string
  titleTh: string
  descriptionEn: string
  descriptionTh: string
  ogImageId: number | null
  seoTitleEn: string
  seoTitleTh: string
  seoDescriptionEn: string
  seoDescriptionTh: string
  noindex: boolean
}

type Props = {
  pageKey: string
  path: string
  status: ContentStatus
  hasUnpublishedChanges: boolean
  hasSnapshot: boolean
  initialMeta: PageMetaValue
  initialSections: EditableSection[]
  options: PickerOptions
  media: MediaInfo[]
  meta: { label: string; value: string }[]
}

export function PageEditor(props: Props) {
  return (
    <MediaIndexProvider initial={props.media}>
      <Inner {...props} />
    </MediaIndexProvider>
  )
}

function Inner({ pageKey, path, status, hasUnpublishedChanges, hasSnapshot, initialMeta, initialSections, options, meta }: Props) {
  const [state, setState] = useState({ meta: initialMeta, sections: initialSections })
  const { dirty, markSavedValue } = useDirty(state)
  const { pending, result, run, errors } = useActionRunner()
  const setMeta = (patch: Partial<PageMetaValue>) => setState((s) => ({ ...s, meta: { ...s.meta, ...patch } }))
  const isHome = pageKey === 'home'
  const livePath = `/en${path === '/' ? '' : path}`

  const submit = (intent: Intent) => {
    if (intent === 'archive') return // pages cannot be archived; the button is not offered
    const sent = state
    run(
      () =>
        savePageAction(
          pageKey,
          { meta: sent.meta, sections: sent.sections.map((s) => ({ id: s.id, type: s.type, visible: s.visible, content: s.content })) },
          intent as 'save' | 'publish' | 'unpublish' | 'draft',
        ),
      {
        onSuccess: (r) => {
          const ids = r.data?.sectionIds ?? []
          const next = { ...sent, sections: sent.sections.map((s, i) => ({ ...s, id: ids[i] ?? s.id })) }
          setState(next)
          markSavedValue(JSON.stringify(next))
        },
      },
    )
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <FormSection title="Page details" description="The page title is used in the browser tab, breadcrumbs and as the default search title.">
          <LocalizedField label="Page title" en={state.meta.titleEn} th={state.meta.titleTh} onEn={(x) => setMeta({ titleEn: x })} onTh={(x) => setMeta({ titleTh: x })} errorEn={errors.titleEn} errorTh={errors.titleTh} required max={120} />
          <LocalizedField
            label="Page description"
            en={state.meta.descriptionEn}
            th={state.meta.descriptionTh}
            onEn={(x) => setMeta({ descriptionEn: x })}
            onTh={(x) => setMeta({ descriptionTh: x })}
            errorEn={errors.descriptionEn}
            errorTh={errors.descriptionTh}
            multiline
            rows={2}
            max={300}
            help="Default meta description when no SEO description is set."
          />
        </FormSection>

        <section aria-labelledby="sections-h">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="sections-h" className="text-[0.95rem] font-semibold">
                Page sections
              </h2>
              <p className="adm-help">Sections appear on the website in this order. Hidden sections are kept but not shown.</p>
            </div>
          </div>
          <SectionList sections={state.sections} onChange={(sections) => setState((s) => ({ ...s, sections }))} errors={errors} options={options} />
        </section>

        <SeoSection
          value={state.meta}
          onChange={setMeta}
          errors={errors}
          fallback={{ nameEn: state.meta.titleEn, nameTh: state.meta.titleTh, textEn: state.meta.descriptionEn, textTh: state.meta.descriptionTh }}
          urlPath={path}
          ogImageId={state.meta.ogImageId}
          onOgImage={(x) => setMeta({ ogImageId: x })}
        />
      </div>
      <div className="xl:sticky xl:top-6 xl:self-start">
        <PublishPanel
          status={status}
          isNew={false}
          pending={pending}
          dirty={dirty}
          onIntent={submit}
          result={result}
          hasUnpublishedChanges={hasUnpublishedChanges}
          previewHref={`/en/preview/page/${pageKey}`}
          liveHref={status === 'published' ? livePath : null}
          allowUnpublish={!isHome}
          allowArchive={false}
          model="workingCopy"
          meta={meta}
          note={
            <p className="adm-help mt-2">
              <strong className="font-semibold text-graphite-900">Save</strong> keeps a working copy you can preview. <strong className="font-semibold text-graphite-900">Publish</strong> replaces what visitors see.
              {isHome ? ' The homepage cannot be taken offline.' : ''}
            </p>
          }
          danger={
            hasUnpublishedChanges && hasSnapshot ? (
              <ConfirmButton
                tone="secondary"
                size="sm"
                label="Discard unpublished changes"
                confirmLabel="Discard changes"
                question="Go back to the live version?"
                disabled={pending}
                onConfirm={() =>
                  run(() => discardPageChangesAction(pageKey), {
                    refresh: false,
                    // A full reload is intended: every section editor must start again from the restored server copy.
                    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                    onSuccess: () => window.location.assign(`/admin/pages/${pageKey}?discarded=1`),
                  })
                }
              />
            ) : null
          }
        />
      </div>
    </div>
  )
}
