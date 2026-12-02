import type { MediaMap, MediaRef } from '@/lib/data/media'
import { getMediaMap } from '@/lib/data/media'
import {
  getPublicProductsByIds,
  getSettings,
  listPublicArticles,
  listPublicProjects,
  listPublishedCategories,
  type SnapshotSection,
} from '@/lib/data/public'
import type { Locale } from '@/lib/i18n/config'
import { getDictionary, type Dictionary } from '@/lib/i18n/dictionary'
import { localizeHref } from '@/lib/i18n/href'
import { collectImageIds } from '@/lib/sections'
import { cx, lt, pick, type LText } from '@/lib/utils'
import { ArrowRight, CheckIcon, InfoIcon, MailIcon, PhoneIcon } from '@/components/icons'
import { Breadcrumbs, type Crumb } from './breadcrumbs'
import { ArticleCard, CategoryTile, ProductCard, ProjectCard } from './cards'
import { InquiryForm, type InquiryFormLabels } from './inquiry-form'
import { ContactDetails } from './contact-details'
import { DemoBadge, Eyebrow, LinkButton, MediaImage, RichText, SectionHeading, SmartLink, TextLink } from './primitives'

type C = Record<string, unknown>
type Ctx = {
  locale: Locale
  dict: Dictionary
  media: MediaMap
  breadcrumbs?: Crumb[]
  sourcePath: string
}

const t = (v: unknown, locale: Locale) => lt(v as LText, locale)
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const img = (ctx: Ctx, v: unknown): MediaRef | null => (typeof v === 'number' ? (ctx.media.get(v) ?? null) : null)
const items = (v: unknown) => (Array.isArray(v) ? (v as C[]) : [])
const ids = (v: unknown) => (Array.isArray(v) ? (v as unknown[]).filter((x): x is number => typeof x === 'number') : [])

export function inquiryLabels(dict: Dictionary): InquiryFormLabels {
  return {
    fieldName: dict.fieldName,
    fieldCompany: dict.fieldCompany,
    fieldEmail: dict.fieldEmail,
    fieldPhone: dict.fieldPhone,
    fieldCountry: dict.fieldCountry,
    fieldDepartment: dict.fieldDepartment,
    fieldSubject: dict.fieldSubject,
    fieldMessage: dict.fieldMessage,
    fieldProduct: dict.fieldProduct,
    fieldConsent: dict.fieldConsent,
    privacy: dict.consentPrivacyLink,
    required: dict.required,
    sendInquiry: dict.sendInquiry,
    sending: dict.sending,
    formSuccessTitle: dict.formSuccessTitle,
    formSuccessBody: dict.formSuccessBody,
    formSuccessNext: dict.formSuccessNext,
    formErrorSummary: dict.formErrorSummary,
    formRateLimited: dict.formRateLimited,
    formServerError: dict.formServerError,
    sendAnother: dict.sendAnother,
    departments: dict.departments,
    errors: dict.errors,
  }
}

/* ───────────────────────── individual sections ───────────────────────── */

function Hero({ c, ctx }: { c: C; ctx: Ctx }) {
  const image = img(ctx, c.image)
  const cta1 = localizeHref(ctx.locale, str(c.cta1Href))
  const cta2 = localizeHref(ctx.locale, str(c.cta2Href))
  return (
    <section className="on-dark relative isolate overflow-hidden bg-graphite-950 text-white">
      <div className="absolute inset-0 -z-10">
        <MediaImage media={image} locale={ctx.locale} fill preload sizes="100vw" className="object-cover object-center" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-graphite-950/95 via-graphite-950/70 to-graphite-950/20" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-graphite-950/80 to-transparent" />
      </div>
      <div className="container-site flex min-h-[min(46rem,calc(100svh-4.5rem))] flex-col justify-center py-24 md:py-32">
        <div className="max-w-3xl">
          <Eyebrow dark>{t(c.eyebrow, ctx.locale)}</Eyebrow>
          <h1 className="type-display mt-7 text-[clamp(2.6rem,6.4vw,5.6rem)]">{t(c.heading, ctx.locale)}</h1>
          {t(c.subtitle, ctx.locale) ? <p className="mt-7 max-w-2xl text-lg leading-relaxed text-titanium-200 md:text-xl">{t(c.subtitle, ctx.locale)}</p> : null}
          {(cta1 && t(c.cta1Label, ctx.locale)) || (cta2 && t(c.cta2Label, ctx.locale)) ? (
            <div className="mt-10 flex flex-wrap gap-4">
              {cta1 && t(c.cta1Label, ctx.locale) ? (
                <LinkButton href={cta1} external={cta1.startsWith('https://')}>
                  {t(c.cta1Label, ctx.locale)}
                </LinkButton>
              ) : null}
              {cta2 && t(c.cta2Label, ctx.locale) ? (
                <LinkButton href={cta2} variant="ghost-dark" external={cta2.startsWith('https://')}>
                  {t(c.cta2Label, ctx.locale)}
                </LinkButton>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 hidden border-t border-white/10 md:block">
        <div className="container-site flex h-14 items-center justify-between font-mono text-[0.6875rem] tracking-[0.14em] text-titanium-400">
          <span>ENCLOSURES</span>
          <span>CONTROL PANELS</span>
          <span>PRECISION COMPONENTS</span>
          <span>INDUSTRIAL EQUIPMENT</span>
          <span className="hidden lg:inline">OEM / ODM</span>
        </div>
      </div>
    </section>
  )
}

function PageHeader({ c, ctx }: { c: C; ctx: Ctx }) {
  const image = img(ctx, c.image)
  return (
    <section className="on-dark relative isolate overflow-hidden bg-graphite-950 text-white">
      {image ? (
        <div className="absolute inset-0 -z-10">
          <MediaImage media={image} locale={ctx.locale} fill preload sizes="100vw" className="object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-graphite-950/95 via-graphite-950/80 to-graphite-950/40" />
        </div>
      ) : (
        <div aria-hidden="true" className="bg-grid-dark absolute inset-0 -z-10 opacity-70" />
      )}
      <div className={cx('container-site', image ? 'py-20 md:py-28 lg:py-32' : 'py-16 md:py-24')}>
        {ctx.breadcrumbs ? <Breadcrumbs items={ctx.breadcrumbs} locale={ctx.locale} label={ctx.dict.breadcrumb} homeLabel={ctx.dict.home} dark className="mb-10" /> : null}
        <div className="max-w-3xl">
          <Eyebrow dark>{t(c.eyebrow, ctx.locale)}</Eyebrow>
          <h1 className="type-display mt-6 text-[clamp(2.2rem,5vw,4.25rem)]">{t(c.heading, ctx.locale)}</h1>
          {t(c.intro, ctx.locale) ? <p className="mt-6 max-w-2xl text-lg leading-relaxed text-titanium-200">{t(c.intro, ctx.locale)}</p> : null}
        </div>
      </div>
    </section>
  )
}

function Intro({ c, ctx }: { c: C; ctx: Ctx }) {
  const facts = items(c.facts)
  const note = t(c.factsNote, ctx.locale)
  return (
    <section className="bg-white py-20 md:py-28">
      <div className="container-site">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} />
          </div>
          <div className="lg:col-span-7">
            <RichText markdown={t(c.body, ctx.locale)} locale={ctx.locale} className="text-graphite-800" />
          </div>
        </div>
        {facts.length ? (
          <div className="mt-16 border-t border-graphite-950">
            <dl className="grid grid-cols-2 lg:grid-cols-4">
              {facts.map((f, i) => (
                <div
                  key={i}
                  className={cx(
                    'flex flex-col-reverse justify-end border-titanium-200 py-8 pr-4',
                    i < 2 && 'border-b lg:border-b-0',
                    i % 2 === 1 && 'border-l pl-5 lg:pl-8',
                    i === 2 && 'lg:border-l lg:pl-8',
                  )}
                >
                  <dt className="mt-3 text-sm text-titanium-600">{t(f.label, ctx.locale)}</dt>
                  <dd className="type-display text-[clamp(2rem,3.2vw,2.75rem)] text-graphite-950">
                    <FigureValue value={str(f.value)} unitClassName="text-titanium-600" />
                  </dd>
                </div>
              ))}
            </dl>
            {note ? (
              <p className="mt-6 flex items-center gap-3 text-sm text-titanium-600">
                <DemoBadge label={ctx.dict.demoData} />
                {note}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}

function TextImage({ c, ctx }: { c: C; ctx: Ctx }) {
  const image = img(ctx, c.image)
  const left = str(c.imagePosition) === 'left'
  const bullets = items(c.bullets)
  const link = str(c.linkHref)
  return (
    <section className="bg-white py-20 md:py-28">
      <div className="container-site grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div className={cx(left && 'lg:order-2')}>
          <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} />
          <RichText markdown={t(c.body, ctx.locale)} locale={ctx.locale} className="mt-6 text-titanium-600" />
          {bullets.length ? (
            <ul className="mt-8 space-y-3 border-t border-titanium-200 pt-8">
              {bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-3 text-graphite-900">
                  <CheckIcon size={20} className="mt-0.5 shrink-0 text-blue-600" />
                  <span>{t(b.text, ctx.locale)}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {link && t(c.linkLabel, ctx.locale) ? (
            <div className="mt-10">
              <TextLink locale={ctx.locale} href={link}>
                {t(c.linkLabel, ctx.locale)}
              </TextLink>
            </div>
          ) : null}
        </div>
        {image ? (
          <div className={cx('relative', left && 'lg:order-1')}>
            <div aria-hidden="true" className={cx('absolute -top-4 h-24 w-24 border-t-2 border-blue-600', left ? '-left-4 border-l-2' : '-right-4 border-r-2')} />
            <div className="relative aspect-[4/3] overflow-hidden bg-graphite-900">
              <MediaImage media={image} locale={ctx.locale} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}

function FeatureGrid({ c, ctx }: { c: C; ctx: Ctx }) {
  const dark = str(c.tone) === 'dark'
  const cols = str(c.columns) || '3'
  const list = items(c.items)
  const gridCols = { '2': 'md:grid-cols-2', '3': 'md:grid-cols-2 lg:grid-cols-3', '4': 'sm:grid-cols-2 lg:grid-cols-4' }[cols] ?? 'md:grid-cols-3'
  return (
    <section className={cx('py-20 md:py-28', dark ? 'on-dark bg-graphite-950 text-white' : 'bg-titanium-50')}>
      <div className="container-site">
        <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} intro={t(c.intro, ctx.locale)} dark={dark} />
        <ul className={cx('mt-14 grid gap-px', gridCols, dark ? 'bg-graphite-800' : 'bg-titanium-200')}>
          {list.map((it, i) => {
            const image = img(ctx, it.image)
            const href = str(it.href)
            const title = t(it.title, ctx.locale)
            return (
              <li key={i} className={cx('group relative flex flex-col', dark ? 'bg-graphite-950' : 'bg-white')}>
                {image ? (
                  <div className="relative aspect-[3/2] overflow-hidden bg-graphite-900">
                    <MediaImage media={image} locale={ctx.locale} fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  </div>
                ) : null}
                <div className="flex flex-1 flex-col p-7 lg:p-8">
                  {!image ? <span className={cx('font-mono text-xs', dark ? 'text-blue-400' : 'text-blue-700')}>{String(i + 1).padStart(2, '0')}</span> : null}
                  <h3 className={cx('text-xl font-semibold', !image && 'mt-6', dark ? 'text-white' : 'text-graphite-950')}>
                    {href ? (
                      <SmartLink locale={ctx.locale} href={href} className="after:absolute after:inset-0 after:content-['']">
                        {title}
                      </SmartLink>
                    ) : (
                      title
                    )}
                  </h3>
                  {t(it.text, ctx.locale) ? <p className={cx('mt-3 leading-relaxed', dark ? 'text-titanium-400' : 'text-titanium-600')}>{t(it.text, ctx.locale)}</p> : null}
                  {href ? (
                    <span aria-hidden="true" className={cx('mt-auto flex pt-6', dark ? 'text-titanium-400 group-hover:text-blue-400' : 'text-titanium-500 group-hover:text-blue-700')}>
                      <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" />
                    </span>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/**
 * A figure with a unit typed after it ("24,000 m²", "24,000 ตร.ม.") is set with a smaller unit, the way the Stats
 * section shows its separate unit field, so the figure itself stays on one line in narrow columns.
 */
function FigureValue({ value, unitClassName }: { value: string; unitClassName?: string }) {
  const m = /^(.*\d\S*)\s+(\D+)$/.exec(value.trim())
  if (!m) return <>{value}</>
  return (
    <>
      {m[1]} <span className={cx('text-[0.5em]', unitClassName)}>{m[2]}</span>
    </>
  )
}

function Stats({ c, ctx }: { c: C; ctx: Ctx }) {
  const list = items(c.items)
  const note = t(c.note, ctx.locale)
  return (
    <section className="on-dark bg-graphite-950 py-20 text-white md:py-24">
      <div className="container-site">
        <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} dark />
        <dl className="mt-12 grid grid-cols-2 gap-px bg-graphite-800 lg:grid-cols-4">
          {list.map((s, i) => (
            <div key={i} className="flex flex-col-reverse bg-graphite-950 p-6 lg:p-8">
              <dt className="mt-3 text-sm text-titanium-400">{t(s.label, ctx.locale)}</dt>
              <dd className="type-display text-[clamp(2rem,4vw,3.25rem)]">
                {str(s.value)}
                {t(s.unit, ctx.locale) ? <span className="ml-1 text-[0.45em] text-titanium-400">{t(s.unit, ctx.locale)}</span> : null}
              </dd>
            </div>
          ))}
        </dl>
        {note ? (
          <p className="mt-6 flex items-center gap-3 text-sm text-titanium-400">
            <DemoBadge label={ctx.dict.demoData} />
            {note}
          </p>
        ) : null}
      </div>
    </section>
  )
}

function Timeline({ c, ctx }: { c: C; ctx: Ctx }) {
  const list = items(c.items)
  const note = t(c.note, ctx.locale)
  return (
    <section className="bg-titanium-50 py-20 md:py-28">
      <div className="container-site">
        <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} />
        <ol className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((m, i) => (
            <li key={i} className="relative border-t border-graphite-950 pt-6">
              <span aria-hidden="true" className="absolute -top-[5px] left-0 size-2.5 bg-blue-600" />
              <p className="type-display text-3xl text-blue-700">{str(m.year)}</p>
              <h3 className="mt-3 text-lg font-semibold text-graphite-950">{t(m.title, ctx.locale)}</h3>
              {t(m.text, ctx.locale) ? <p className="mt-2 leading-relaxed text-titanium-600">{t(m.text, ctx.locale)}</p> : null}
            </li>
          ))}
        </ol>
        {note ? (
          <p className="mt-12 flex items-center gap-3 text-sm text-titanium-600">
            <DemoBadge label={ctx.dict.demoData} />
            {note}
          </p>
        ) : null}
      </div>
    </section>
  )
}

function Steps({ c, ctx }: { c: C; ctx: Ctx }) {
  const list = items(c.items)
  return (
    <section className="bg-white py-20 md:py-28">
      <div className="container-site">
        <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} intro={t(c.intro, ctx.locale)} />
        <ol className="mt-14 grid gap-px bg-titanium-200 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((s, i) => (
            <li key={i} className="flex flex-col bg-white p-7">
              <span className="flex items-center gap-3 font-mono text-xs text-blue-700">
                {String(i + 1).padStart(2, '0')}
                <span aria-hidden="true" className="h-px flex-1 bg-titanium-200" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-graphite-950">{t(s.title, ctx.locale)}</h3>
              {t(s.text, ctx.locale) ? <p className="mt-2 text-[0.95rem] leading-relaxed text-titanium-600">{t(s.text, ctx.locale)}</p> : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Gallery({ c, ctx }: { c: C; ctx: Ctx }) {
  const list = items(c.items)
    .map((g) => ({ image: img(ctx, g.image), caption: t(g.caption, ctx.locale) }))
    .filter((g) => g.image)
  if (!list.length) return null
  return (
    <section className="bg-white py-20 md:py-28">
      <div className="container-site">
        <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} />
        <ul className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {list.map((g, i) => (
            <li key={i} className={cx('group relative', i === 0 && 'col-span-2 row-span-2')}>
              <figure className="h-full">
                <div className={cx('relative h-full overflow-hidden bg-graphite-900', i === 0 ? 'aspect-square md:aspect-auto md:min-h-full' : 'aspect-square')}>
                  <MediaImage
                    media={g.image}
                    locale={ctx.locale}
                    fill
                    sizes={i === 0 ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                </div>
                {g.caption ? (
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-graphite-950/90 to-transparent px-4 pb-3 pt-10 text-sm font-medium text-white">
                    {g.caption}
                  </figcaption>
                ) : null}
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function SpecTable({ c, ctx }: { c: C; ctx: Ctx }) {
  const list = items(c.items)
  const hasNotes = list.some((r) => t(r.note, ctx.locale))
  return (
    <section className="bg-titanium-50 py-20 md:py-28">
      <div className="container-site grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} />
          {t(c.intro, ctx.locale) ? (
            <p className="mt-6 flex items-start gap-3 text-sm text-titanium-600">
              <DemoBadge label={ctx.dict.demoData} className="shrink-0" />
              <span>{t(c.intro, ctx.locale)}</span>
            </p>
          ) : null}
        </div>
        <div className="lg:col-span-8">
          <table className="w-full border-t border-graphite-950 text-left">
            <tbody>
              {list.map((r, i) => (
                <tr key={i} className="flex flex-col border-b border-titanium-200 py-4 md:table-row md:py-0">
                  <th scope="row" className="pr-6 font-semibold text-graphite-950 md:w-1/3 md:py-5 md:align-top">
                    {t(r.label, ctx.locale)}
                  </th>
                  <td className="mt-1 text-graphite-800 md:mt-0 md:py-5 md:align-top">{t(r.value, ctx.locale)}</td>
                  {hasNotes ? <td className="mt-1 font-mono text-xs uppercase tracking-wider text-titanium-600 md:mt-0 md:py-5 md:pl-6 md:text-right md:align-top">{t(r.note, ctx.locale)}</td> : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

function Certifications({ c, ctx }: { c: C; ctx: Ctx }) {
  const list = items(c.items)
  return (
    <section className="bg-white py-20 md:py-28">
      <div className="container-site">
        <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} intro={t(c.intro, ctx.locale)} />
        <div role="note" className="mt-8 flex items-start gap-3 border border-signal-amber/40 bg-[#fff6e5] p-5 text-[0.95rem] text-[#6b3f00]">
          <InfoIcon size={20} className="mt-0.5 shrink-0" />
          <p>{t(c.note, ctx.locale)}</p>
        </div>
        <ul className="mt-10 grid gap-px bg-titanium-200 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((cert, i) => (
            <li key={i} className="relative flex flex-col bg-white p-7">
              <DemoBadge label={ctx.dict.demoBadge} className="absolute right-5 top-5" />
              <p className="type-wide font-mono text-2xl font-medium text-graphite-950">{str(cert.code)}</p>
              <h3 className="mt-4 font-semibold text-graphite-950">{t(cert.title, ctx.locale)}</h3>
              {t(cert.text, ctx.locale) ? <p className="mt-2 text-[0.92rem] leading-relaxed text-titanium-600">{t(cert.text, ctx.locale)}</p> : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

async function FeaturedProducts({ c, ctx }: { c: C; ctx: Ctx }) {
  const list = await getPublicProductsByIds(ids(c.productIds))
  if (!list.length) return null
  return (
    <section className="bg-titanium-50 py-20 md:py-28">
      <div className="container-site">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} intro={t(c.intro, ctx.locale)} />
          {t(c.linkLabel, ctx.locale) ? (
            <TextLink locale={ctx.locale} href="/products">
              {t(c.linkLabel, ctx.locale)}
            </TextLink>
          ) : null}
        </div>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} locale={ctx.locale} dict={ctx.dict} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

async function CategoryGrid({ c, ctx }: { c: C; ctx: Ctx }) {
  const all = await listPublishedCategories()
  const selected = ids(c.categoryIds)
  const list = selected.length ? (selected.map((id) => all.find((x) => x.id === id)).filter(Boolean) as typeof all) : all
  if (!list.length) return null
  return (
    <section className="bg-white py-20 md:py-28">
      <div className="container-site">
        <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} intro={t(c.intro, ctx.locale)} />
        <ul className="mt-12 grid gap-4 md:grid-cols-2">
          {list.map((cat, i) => (
            <li key={cat.id}>
              <CategoryTile category={cat} locale={ctx.locale} dict={ctx.dict} index={i} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

async function FeaturedProjects({ c, ctx }: { c: C; ctx: Ctx }) {
  const selected = ids(c.projectIds)
  const list = selected.length ? await listPublicProjects(selected) : await listPublicProjects(undefined, 3)
  if (!list.length) return null
  return (
    <section className="bg-white py-20 md:py-28">
      <div className="container-site">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} intro={t(c.intro, ctx.locale)} />
          {t(c.linkLabel, ctx.locale) ? (
            <TextLink locale={ctx.locale} href="/projects">
              {t(c.linkLabel, ctx.locale)}
            </TextLink>
          ) : null}
        </div>
        <ul className="mt-12 grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <li key={p.id}>
              <ProjectCard project={p} locale={ctx.locale} dict={ctx.dict} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

async function LatestNews({ c, ctx }: { c: C; ctx: Ctx }) {
  const count = typeof c.count === 'number' ? Math.min(Math.max(c.count, 1), 6) : 3
  const { items: list } = await listPublicArticles({ page: 1, pageSize: count })
  if (!list.length) return null
  return (
    <section className="bg-titanium-50 py-20 md:py-28">
      <div className="container-site">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} />
          {t(c.linkLabel, ctx.locale) ? (
            <TextLink locale={ctx.locale} href="/news">
              {t(c.linkLabel, ctx.locale)}
            </TextLink>
          ) : null}
        </div>
        <ul className="mt-12 grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => (
            <li key={a.id}>
              <ArticleCard article={a} locale={ctx.locale} dict={ctx.dict} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Cta({ c, ctx }: { c: C; ctx: Ctx }) {
  const image = img(ctx, c.image)
  const href = localizeHref(ctx.locale, str(c.buttonHref))
  return (
    <section className="on-dark relative isolate overflow-hidden bg-graphite-950 text-white">
      {image ? (
        <div className="absolute inset-0 -z-10">
          <MediaImage media={image} locale={ctx.locale} fill sizes="100vw" quality={70} className="object-cover opacity-60" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-graphite-950 via-graphite-950/85 to-graphite-950/40" />
        </div>
      ) : (
        <div aria-hidden="true" className="bg-grid-dark absolute inset-0 -z-10" />
      )}
      <div className="container-site py-20 md:py-28">
        <div className="max-w-2xl">
          <Eyebrow dark>{t(c.eyebrow, ctx.locale)}</Eyebrow>
          <h2 className="type-wide mt-6 text-[clamp(1.9rem,3.6vw,3rem)]">{t(c.heading, ctx.locale)}</h2>
          {t(c.text, ctx.locale) ? <p className="mt-5 text-lg leading-relaxed text-titanium-200">{t(c.text, ctx.locale)}</p> : null}
          {href ? (
            <div className="mt-10">
              <LinkButton href={href} external={href.startsWith('https://')}>
                {t(c.buttonLabel, ctx.locale)}
              </LinkButton>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}

function Departments({ c, ctx }: { c: C; ctx: Ctx }) {
  const list = items(c.items)
  const note = t(c.note, ctx.locale)
  return (
    <section className="bg-titanium-50 py-20 md:py-28">
      <div className="container-site">
        <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} />
        {/* Each card spans three rows of the list's grid (subgrid), so names, descriptions and contact lines
            start at the same height in every card of a row, also when a card has no phone number. */}
        <ul className="mt-12 grid gap-px bg-titanium-200 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((d, i) => (
            <li key={i} className="row-span-3 grid grid-rows-subgrid gap-y-0 bg-white p-7">
              <h3 className="row-start-1 text-lg font-semibold text-graphite-950">{t(d.name, ctx.locale)}</h3>
              {t(d.text, ctx.locale) ? <p className="row-start-2 mt-2 text-[0.95rem] leading-relaxed text-titanium-600">{t(d.text, ctx.locale)}</p> : null}
              <div className="row-start-3 space-y-2 pt-6 text-sm">
                {str(d.email) ? (
                  <a href={`mailto:${str(d.email)}`} className="flex items-center gap-2 break-all text-blue-700 hover:underline">
                    <MailIcon size={16} className="shrink-0" />
                    {str(d.email)}
                  </a>
                ) : null}
                {str(d.phone) ? (
                  <a href={`tel:${str(d.phone).replace(/[^+0-9]/g, '')}`} className="flex items-center gap-2 text-graphite-900 hover:underline">
                    <PhoneIcon size={16} className="shrink-0" />
                    {str(d.phone)}
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        {note ? (
          <p className="mt-6 flex items-center gap-3 text-sm text-titanium-600">
            <DemoBadge label={ctx.dict.demoData} />
            {note}
          </p>
        ) : null}
      </div>
    </section>
  )
}

async function ContactFormSection({ c, ctx }: { c: C; ctx: Ctx }) {
  const settings = await getSettings()
  return (
    <section className="bg-white py-20 md:py-28" id="inquiry">
      <div className="container-site grid gap-14 lg:grid-cols-12 lg:gap-20">
        <div className="lg:col-span-7">
          <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} intro={t(c.intro, ctx.locale)} />
          <div className="mt-10">
            <InquiryForm locale={ctx.locale} labels={inquiryLabels(ctx.dict)} sourcePath={ctx.sourcePath} privacyHref={`/${ctx.locale}/privacy`} />
          </div>
        </div>
        <aside className="lg:col-span-5">
          <ContactDetails settings={settings} locale={ctx.locale} dict={ctx.dict} />
        </aside>
      </div>
    </section>
  )
}

function RichTextSection({ c, ctx }: { c: C; ctx: Ctx }) {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container-site">
        <div className="mx-auto max-w-3xl">
          {t(c.eyebrow, ctx.locale) || t(c.heading, ctx.locale) ? <SectionHeading eyebrow={t(c.eyebrow, ctx.locale)} heading={t(c.heading, ctx.locale)} className="mb-10" /> : null}
          <RichText markdown={t(c.body, ctx.locale)} locale={ctx.locale} />
        </div>
      </div>
    </section>
  )
}

/* ───────────────────────── renderer ───────────────────────── */

const RENDERERS: Record<string, (p: { c: C; ctx: Ctx }) => React.ReactNode | Promise<React.ReactNode>> = {
  hero: Hero,
  pageHeader: PageHeader,
  intro: Intro,
  textImage: TextImage,
  featureGrid: FeatureGrid,
  stats: Stats,
  timeline: Timeline,
  steps: Steps,
  gallery: Gallery,
  specTable: SpecTable,
  certifications: Certifications,
  featuredProducts: FeaturedProducts,
  categoryGrid: CategoryGrid,
  featuredProjects: FeaturedProjects,
  latestNews: LatestNews,
  cta: Cta,
  departments: Departments,
  contactForm: ContactFormSection,
  richText: RichTextSection,
}

export async function loadSectionMedia(sections: SnapshotSection[]) {
  return getMediaMap(sections.flatMap((s) => collectImageIds(s.type, s.content)))
}

/** Renders published (or previewed) sections. Unknown section types are skipped. */
export async function PageSections({
  sections,
  locale,
  breadcrumbs,
  sourcePath,
  media,
}: {
  sections: SnapshotSection[]
  locale: Locale
  breadcrumbs?: Crumb[]
  sourcePath: string
  media?: MediaMap
}) {
  const ctx: Ctx = { locale, dict: getDictionary(locale), media: media ?? (await loadSectionMedia(sections)), breadcrumbs, sourcePath }
  return (
    <>
      {sections.map((s) => {
        const R = RENDERERS[s.type]
        if (!R) return null
        return (
          <div key={s.id} id={`section-${s.id}`} data-section={s.type}>
            <R c={s.content} ctx={ctx} />
          </div>
        )
      })}
    </>
  )
}

export function sectionsOfType(sections: SnapshotSection[], types: string[]) {
  return sections.filter((s) => types.includes(s.type))
}

export function sectionsExcept(sections: SnapshotSection[], types: string[]) {
  return sections.filter((s) => !types.includes(s.type))
}

export { pick }
