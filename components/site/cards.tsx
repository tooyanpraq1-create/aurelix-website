import Link from 'next/link'
import type { ArticleCard as ArticleCardData, ProductCard as ProductCardData, PublicCategory, PublicProject } from '@/lib/data/public'
import type { Locale } from '@/lib/i18n/config'
import type { Dictionary } from '@/lib/i18n/dictionary'
import { formatDate, pick } from '@/lib/utils'
import { ArrowRight } from '@/components/icons'
import { MediaImage } from './primitives'

export function ProductCard({ product, locale, dict, headingLevel = 'h3' }: { product: ProductCardData; locale: Locale; dict: Dictionary; headingLevel?: 'h2' | 'h3' }) {
  const H = headingLevel
  const name = pick(locale, product.nameEn, product.nameTh)
  const category = pick(locale, product.categoryNameEn, product.categoryNameTh)
  return (
    <article className="group relative flex h-full flex-col border border-titanium-200 bg-white transition-colors duration-300 hover:border-graphite-950">
      <div className="relative aspect-[4/3] overflow-hidden bg-graphite-900">
        <MediaImage
          media={product.image}
          locale={locale}
          fill
          sizes="(min-width: 1280px) 400px, (min-width: 768px) 45vw, 100vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        <span className="absolute left-3 top-3 bg-graphite-950/80 px-2 py-1 font-mono text-[0.6875rem] tracking-[0.08em] text-titanium-200">{product.sku}</span>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {category ? <p className="type-label mb-2 !text-[0.6875rem] text-titanium-600">{category}</p> : null}
        <H className="text-lg font-semibold leading-snug text-graphite-950">
          <Link href={`/${locale}/products/${product.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {name}
          </Link>
        </H>
        {product.summaryEn ? <p className="mt-2 line-clamp-2 text-[0.92rem] leading-relaxed text-titanium-600">{pick(locale, product.summaryEn, product.summaryTh)}</p> : null}
        <span className="mt-auto flex items-center gap-2 pt-5 text-sm font-semibold text-blue-700" aria-hidden="true">
          {dict.viewProduct}
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </article>
  )
}

export function CategoryTile({ category, locale, dict, index }: { category: PublicCategory; locale: Locale; dict: Dictionary; index: number }) {
  const name = pick(locale, category.nameEn, category.nameTh)
  return (
    <article className="group relative flex h-full flex-col overflow-hidden bg-graphite-950 text-white">
      <div className="relative aspect-[16/10] overflow-hidden">
        <MediaImage
          media={category.image}
          locale={locale}
          fill
          sizes="(min-width: 1280px) 620px, (min-width: 768px) 50vw, 100vw"
          className="object-cover opacity-90 transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-graphite-950 via-graphite-950/10 to-transparent" />
        <span className="absolute left-5 top-5 font-mono text-xs text-titanium-300">{String(index + 1).padStart(2, '0')}</span>
      </div>
      <div className="relative -mt-16 flex flex-1 flex-col p-6 sm:p-8">
        <h3 className="type-wide text-2xl font-semibold">
          <Link href={`/${locale}/products/category/${category.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {name}
          </Link>
        </h3>
        <p className="mt-3 line-clamp-3 text-[0.95rem] leading-relaxed text-titanium-300">{pick(locale, category.descriptionEn, category.descriptionTh)}</p>
        <span aria-hidden="true" className="mt-auto flex items-center justify-between pt-6 font-mono text-xs text-titanium-400">
          <span>{dict.productCount(category.productCount)}</span>
          <span className="flex size-10 items-center justify-center border border-white/20 transition-colors group-hover:border-blue-400 group-hover:bg-blue-600">
            <ArrowRight size={18} />
          </span>
        </span>
      </div>
    </article>
  )
}

export function ProjectCard({
  project,
  locale,
  dict,
  large = false,
  headingLevel = 'h3',
}: {
  project: PublicProject
  locale: Locale
  dict: Dictionary
  large?: boolean
  headingLevel?: 'h2' | 'h3'
}) {
  const H = headingLevel
  const title = pick(locale, project.titleEn, project.titleTh)
  return (
    <article className="group relative flex h-full flex-col">
      <div className={`relative overflow-hidden bg-graphite-900 ${large ? 'aspect-[16/10]' : 'aspect-[4/3]'}`}>
        <MediaImage
          media={project.cover}
          locale={locale}
          fill
          sizes={large ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'}
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        <span className="absolute left-4 top-4 bg-white px-2.5 py-1 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-graphite-950">
          {pick(locale, project.industryEn, project.industryTh)}
        </span>
      </div>
      <div className="flex flex-1 flex-col pt-5">
        <p className="type-label !text-[0.6875rem] text-titanium-600">
          {project.year ?? ''} {project.year ? '·' : ''} {dict.demoData}
        </p>
        <H className={`mt-2 font-semibold leading-snug text-graphite-950 ${large ? 'text-2xl' : 'text-xl'}`}>
          <Link href={`/${locale}/projects/${project.slug}`} className="after:absolute after:inset-0 after:content-[''] group-hover:text-blue-700">
            {title}
          </Link>
        </H>
        <p className="mt-2 line-clamp-3 text-[0.95rem] leading-relaxed text-titanium-600">{pick(locale, project.summaryEn, project.summaryTh)}</p>
        <span aria-hidden="true" className="mt-auto flex items-center gap-2 pt-4 text-sm font-semibold text-graphite-950">
          {dict.viewProject}
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </article>
  )
}

export function ArticleCard({ article, locale, dict, featured = false }: { article: ArticleCardData; locale: Locale; dict: Dictionary; featured?: boolean }) {
  const title = pick(locale, article.titleEn, article.titleTh)
  return (
    <article className={`group relative flex h-full flex-col ${featured ? 'lg:flex-row lg:gap-10' : ''}`}>
      <div className={`relative overflow-hidden bg-graphite-900 ${featured ? 'aspect-[16/10] lg:w-3/5' : 'aspect-[16/10]'}`}>
        <MediaImage
          media={article.image}
          locale={locale}
          fill
          sizes={featured ? '(min-width: 1024px) 60vw, 100vw' : '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'}
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
      </div>
      <div className={`flex flex-1 flex-col pt-5 ${featured ? 'lg:justify-center lg:pt-0' : ''}`}>
        <p className="type-label flex flex-wrap items-center gap-x-3 gap-y-1 !text-[0.6875rem] text-titanium-600">
          {article.categoryNameEn ? <span className="text-blue-700">{pick(locale, article.categoryNameEn, article.categoryNameTh)}</span> : null}
          {article.publishedAt ? <time dateTime={new Date(article.publishedAt).toISOString()}>{formatDate(article.publishedAt, locale)}</time> : null}
        </p>
        <h3 className={`mt-3 font-semibold leading-snug text-graphite-950 group-hover:text-blue-700 ${featured ? 'text-2xl lg:text-3xl' : 'text-xl'}`}>
          <Link href={`/${locale}/news/${article.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {title}
          </Link>
        </h3>
        <p className={`mt-3 text-[0.95rem] leading-relaxed text-titanium-600 ${featured ? 'line-clamp-4' : 'line-clamp-3'}`}>{pick(locale, article.excerptEn, article.excerptTh)}</p>
        <span aria-hidden="true" className="mt-auto flex items-center gap-2 pt-4 text-sm font-semibold text-graphite-950">
          {dict.readArticle}
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </article>
  )
}
