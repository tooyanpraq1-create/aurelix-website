import { type ProjectDetail } from '@/lib/data/public'
import type { Locale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionary'
import { pick } from '@/lib/utils'
import { Breadcrumbs } from './breadcrumbs'
import { ProjectCard } from './cards'
import { DemoBadge, Eyebrow, LinkButton, MediaImage, RichText } from './primitives'

/** Project (case study) page body, shared by the public route and the authenticated preview. */
export function ProjectDetailView({ detail, locale, projectsTitle }: { detail: ProjectDetail; locale: Locale; projectsTitle: string }) {
  const dict = getDictionary(locale)
  const { project, cover, gallery, others } = detail
  const title = pick(locale, project.titleEn, project.titleTh)
  const facts = [
    { label: dict.industry, value: pick(locale, project.industryEn, project.industryTh) },
    { label: dict.location, value: pick(locale, project.locationEn, project.locationTh) },
    { label: dict.year, value: project.year ? String(project.year) : '' },
  ].filter((f) => f.value)
  const blocks = [
    { key: 'challenge', label: dict.challenge, body: pick(locale, project.challengeEn, project.challengeTh) },
    { key: 'solution', label: dict.solution, body: pick(locale, project.solutionEn, project.solutionTh) },
    { key: 'outcome', label: dict.outcome, body: pick(locale, project.outcomeEn, project.outcomeTh) },
  ].filter((b) => b.body.trim())
  const extraImages = gallery.filter((g) => g.id !== cover?.id)

  return (
    <>
      <section className="on-dark relative isolate overflow-hidden bg-graphite-950 text-white">
        <div className="absolute inset-0 -z-10">
          <MediaImage media={cover} locale={locale} fill preload sizes="100vw" className="object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-graphite-950/95 via-graphite-950/80 to-graphite-950/30" />
        </div>
        <div className="container-site py-16 md:py-24 lg:py-28">
          <Breadcrumbs locale={locale} label={dict.breadcrumb} homeLabel={dict.home} dark className="mb-10" items={[{ label: projectsTitle, path: '/projects' }, { label: title }]} />
          <div className="max-w-3xl">
            <Eyebrow dark>{pick(locale, project.industryEn, project.industryTh)}</Eyebrow>
            <h1 className="type-display mt-6 text-[clamp(2.1rem,4.6vw,3.9rem)]">{title}</h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-titanium-200">{pick(locale, project.summaryEn, project.summaryTh)}</p>
          </div>
          <div className="mt-12 flex flex-wrap items-end gap-x-12 gap-y-6 border-t border-white/15 pt-8">
            <dl className="flex flex-wrap gap-x-12 gap-y-6">
              {facts.map((f) => (
                <div key={f.label}>
                  <dt className="type-label !text-[0.6875rem] text-titanium-400">{f.label}</dt>
                  <dd className="mt-2 font-semibold text-white">{f.value}</dd>
                </div>
              ))}
            </dl>
            <DemoBadge label={dict.demoData} />
          </div>
        </div>
      </section>

      <section className="bg-white py-16 md:py-24">
        <div className="container-site space-y-14 md:space-y-20">
          {blocks.map((b, i) => (
            <div key={b.key} className="grid gap-6 border-t border-graphite-950 pt-8 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-4">
                <p className="font-mono text-xs text-blue-700">{String(i + 1).padStart(2, '0')}</p>
                <h2 className="type-wide mt-3 text-3xl text-graphite-950">{b.label}</h2>
              </div>
              <div className="lg:col-span-8">
                <RichText markdown={b.body} locale={locale} className="text-lg text-graphite-800" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {extraImages.length ? (
        <section className="bg-titanium-50 py-16 md:py-20" aria-label={dict.productGallery}>
          <div className="container-site">
            <ul className="grid gap-4 sm:grid-cols-2">
              {extraImages.map((g) => (
                <li key={g.id} className="relative aspect-[3/2] overflow-hidden bg-graphite-900">
                  <MediaImage media={g} locale={locale} fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="on-dark bg-graphite-950 py-16 text-white md:py-20">
        <div className="container-site flex flex-wrap items-center justify-between gap-8">
          <div className="max-w-2xl">
            <h2 className="type-wide text-[clamp(1.6rem,3vw,2.4rem)]">{dict.formTitle}</h2>
            <p className="mt-3 text-titanium-300">{dict.productInquiryIntro}</p>
          </div>
          <LinkButton href={`/${locale}/contact`}>{dict.contactUs}</LinkButton>
        </div>
      </section>

      {others.length ? (
        <section className="bg-white py-16 md:py-24">
          <div className="container-site">
            <h2 className="type-wide text-3xl text-graphite-950">{dict.otherProjects}</h2>
            <ul className="mt-10 grid gap-x-6 gap-y-12 md:grid-cols-3">
              {others.map((p) => (
                <li key={p.id}>
                  <ProjectCard project={p} locale={locale} dict={dict} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  )
}
