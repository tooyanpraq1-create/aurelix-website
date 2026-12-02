import Link from 'next/link'
import { getSettings, type ArticleDetail } from '@/lib/data/public'
import type { Locale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionary'
import { absoluteUrl, jsonLd, localePath } from '@/lib/seo'
import { formatDate, pick } from '@/lib/utils'
import { ArrowLeft } from '@/components/icons'
import { Breadcrumbs } from './breadcrumbs'
import { ArticleCard } from './cards'
import { MediaImage, RichText } from './primitives'

/** News article body, shared by the public route and the authenticated preview. */
export async function ArticleDetailView({ detail, locale, newsTitle, preview = false }: { detail: ArticleDetail; locale: Locale; newsTitle: string; preview?: boolean }) {
  const dict = getDictionary(locale)
  const settings = await getSettings()
  const { article, category, image, related } = detail
  const title = pick(locale, article.titleEn, article.titleTh)
  const excerpt = pick(locale, article.excerptEn, article.excerptTh)
  const body = pick(locale, article.bodyEn, article.bodyTh)
  const company = pick(locale, settings.companyNameEn, settings.companyNameTh)
  const path = `/news/${article.slug}`
  const publisher = {
    '@type': 'Organization',
    name: company,
    ...(settings.logo ? { logo: { '@type': 'ImageObject', url: absoluteUrl(settings.logo.url) } } : {}),
  }
  const structured = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: title,
    description: excerpt,
    inLanguage: locale,
    mainEntityOfPage: absoluteUrl(localePath(locale, path)),
    ...(image ? { image: [absoluteUrl(image.url)] } : {}),
    ...(article.publishedAt ? { datePublished: new Date(article.publishedAt).toISOString() } : {}),
    dateModified: new Date(article.updatedAt).toISOString(),
    author: publisher,
    publisher,
  }

  return (
    <article>
      {!preview ? <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} /> : null}
      <header className="bg-white">
        <div className="container-site pt-8">
          <Breadcrumbs locale={locale} label={dict.breadcrumb} homeLabel={dict.home} items={[{ label: newsTitle, path: '/news' }, { label: title }]} />
        </div>
        <div className="container-site pb-10 pt-12 md:pt-16">
          <div className="mx-auto max-w-3xl">
            <p className="type-label flex flex-wrap items-center gap-x-4 gap-y-1 !text-[0.7rem] text-titanium-600">
              {category ? (
                <Link href={`/${locale}/news?category=${category.slug}`} className="text-blue-700 hover:underline">
                  {pick(locale, category.nameEn, category.nameTh)}
                </Link>
              ) : null}
              {article.publishedAt ? (
                <span>
                  <span className="sr-only">{dict.publishedOn}: </span>
                  <time dateTime={new Date(article.publishedAt).toISOString()}>{formatDate(article.publishedAt, locale)}</time>
                </span>
              ) : null}
            </p>
            <h1 className="type-wide mt-6 text-[clamp(2rem,4.4vw,3.4rem)] leading-[1.08] text-graphite-950">{title}</h1>
            {excerpt ? <p className="mt-6 text-xl leading-relaxed text-titanium-600">{excerpt}</p> : null}
          </div>
        </div>
        {image ? (
          <div className="container-site">
            <div className="relative aspect-[16/9] overflow-hidden bg-graphite-900">
              <MediaImage media={image} locale={locale} fill preload sizes="(min-width: 1320px) 1240px, 100vw" className="object-cover" />
            </div>
          </div>
        ) : null}
      </header>

      <div className="bg-white py-12 md:py-16">
        <div className="container-site">
          <RichText markdown={body} locale={locale} className="mx-auto max-w-3xl text-[1.07rem] text-graphite-800" />
          <div className="mx-auto mt-14 max-w-3xl border-t border-titanium-200 pt-6">
            <Link href={`/${locale}/news`} className="group inline-flex items-center gap-2 font-semibold text-graphite-950 hover:text-blue-700">
              <ArrowLeft size={18} className="transition-transform group-hover:-translate-x-0.5" />
              {dict.allNews}
            </Link>
          </div>
        </div>
      </div>

      {related.length ? (
        <aside className="bg-titanium-50 py-16 md:py-20" aria-labelledby="related-articles">
          <div className="container-site">
            <h2 id="related-articles" className="type-wide text-3xl text-graphite-950">
              {dict.relatedArticles}
            </h2>
            <ul className="mt-10 grid gap-x-6 gap-y-12 md:grid-cols-3">
              {related.map((a) => (
                <li key={a.id}>
                  <ArticleCard article={a} locale={locale} dict={dict} />
                </li>
              ))}
            </ul>
          </div>
        </aside>
      ) : null}
    </article>
  )
}
