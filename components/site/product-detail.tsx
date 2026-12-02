import Link from 'next/link'
import { getSettings, type ProductDetail } from '@/lib/data/public'
import type { Locale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionary'
import { absoluteUrl, jsonLd, localePath } from '@/lib/seo'
import { formatBytes, lines, pick } from '@/lib/utils'
import { CheckIcon, DownloadIcon, FileIcon } from '@/components/icons'
import { Breadcrumbs } from './breadcrumbs'
import { ProductCard } from './cards'
import { InquiryForm } from './inquiry-form'
import { DemoBadge, LinkButton, RichText } from './primitives'
import { ProductGallery } from './product-gallery'
import { inquiryLabels } from './sections'

/** Product page body, shared by the public route and the authenticated draft preview. */
export async function ProductDetailView({ detail, locale, preview = false }: { detail: ProductDetail; locale: Locale; preview?: boolean }) {
  const dict = getDictionary(locale)
  const settings = await getSettings()
  const { product, category, images, specs, documents, related } = detail
  const name = pick(locale, product.nameEn, product.nameTh)
  const summary = pick(locale, product.summaryEn, product.summaryTh)
  const description = pick(locale, product.descriptionEn, product.descriptionTh)
  const applications = lines(pick(locale, product.applicationsEn, product.applicationsTh))
  const categoryName = category ? pick(locale, category.nameEn, category.nameTh) : ''
  const path = `/products/${product.slug}`
  const keySpecs = specs.slice(0, 4)

  const structured = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    sku: product.sku,
    description: summary,
    url: absoluteUrl(localePath(locale, path)),
    image: images.map((i) => absoluteUrl(i.url)),
    brand: { '@type': 'Brand', name: pick(locale, settings.companyNameEn, settings.companyNameTh) },
    ...(categoryName ? { category: categoryName } : {}),
    additionalProperty: specs.map((s) => ({ '@type': 'PropertyValue', name: pick(locale, s.labelEn, s.labelTh), value: pick(locale, s.valueEn, s.valueTh) })),
  }

  return (
    <>
      {!preview ? <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} /> : null}
      <section className="bg-white">
        <div className="container-site pt-8">
          <Breadcrumbs
            locale={locale}
            label={dict.breadcrumb}
            homeLabel={dict.home}
            items={[{ label: dict.products, path: '/products' }, ...(category ? [{ label: categoryName, path: `/products/category/${category.slug}` }] : []), { label: name }]}
          />
        </div>
        <div className="container-site grid gap-10 pb-16 pt-8 lg:grid-cols-12 lg:gap-16 lg:pb-24 lg:pt-12">
          <div className="lg:col-span-7">
            <ProductGallery
              images={images.map((m) => ({ url: m.url, alt: pick(locale, m.altEn, m.altTh) || name, width: m.width, height: m.height }))}
              label={dict.productGallery}
              thumbLabels={images.map((_, i) => dict.showImage(i + 1))}
              sku={product.sku}
            />
          </div>
          <div className="lg:col-span-5">
            {category ? (
              <Link href={`/${locale}/products/category/${category.slug}`} className="type-label !text-[0.7rem] text-blue-700 hover:underline">
                {categoryName}
              </Link>
            ) : null}
            <h1 className="type-wide mt-4 text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.08] text-graphite-950">{name}</h1>
            <p className="mt-4 font-mono text-sm text-titanium-600">
              {dict.sku}: <span className="text-graphite-950">{product.sku}</span>
            </p>
            {summary ? <p className="mt-6 text-lg leading-relaxed text-graphite-800">{summary}</p> : null}
            {keySpecs.length ? (
              <dl className="mt-8 grid grid-cols-2 border-t border-graphite-950">
                {keySpecs.map((s, i) => (
                  <div key={s.id} className={`flex flex-col-reverse border-b border-titanium-200 py-4 ${i % 2 === 1 ? 'border-l pl-4' : 'pr-4'}`}>
                    <dt className="mt-1 text-xs text-titanium-600">{pick(locale, s.labelEn, s.labelTh)}</dt>
                    <dd className="font-semibold text-graphite-950">{pick(locale, s.valueEn, s.valueTh)}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="#inquiry" arrow={false}>
                {dict.requestInfo}
              </LinkButton>
              {documents[0] ? (
                <LinkButton href={documents[0].file.url} variant="ghost" download arrow={false}>
                  <DownloadIcon size={18} />
                  {pick(locale, documents[0].titleEn, documents[0].titleTh)}
                </LinkButton>
              ) : null}
            </div>
            <p className="mt-6">
              <DemoBadge label={dict.demoData} />
            </p>
          </div>
        </div>
      </section>

      {description ? (
        <section className="border-t border-titanium-200 bg-white py-16 md:py-20" aria-labelledby="overview">
          <div className="container-site grid gap-8 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-4">
              <h2 id="overview" className="type-wide text-3xl text-graphite-950">
                {dict.overview}
              </h2>
            </div>
            <div className="lg:col-span-8">
              <RichText markdown={description} locale={locale} className="text-graphite-800" />
            </div>
          </div>
        </section>
      ) : null}

      {specs.length ? (
        <section className="bg-titanium-50 py-16 md:py-20" aria-labelledby="specifications">
          <div className="container-site grid gap-8 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-4">
              <h2 id="specifications" className="type-wide text-3xl text-graphite-950">
                {dict.specifications}
              </h2>
              <p className="mt-4">
                <DemoBadge label={dict.demoData} />
              </p>
            </div>
            <div className="lg:col-span-8">
              <table className="w-full border-t border-graphite-950 text-left">
                <caption className="sr-only">
                  {dict.specifications}: {name}
                </caption>
                <tbody>
                  {specs.map((s) => (
                    <tr key={s.id} className="flex flex-col border-b border-titanium-200 py-3 sm:table-row sm:py-0">
                      <th scope="row" className="font-medium text-titanium-600 sm:w-2/5 sm:py-4 sm:pr-6 sm:align-top">
                        {pick(locale, s.labelEn, s.labelTh)}
                      </th>
                      <td className="font-semibold text-graphite-950 sm:py-4 sm:align-top">{pick(locale, s.valueEn, s.valueTh)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : null}

      {applications.length || documents.length ? (
        <section className="bg-white py-16 md:py-20">
          <div className="container-site grid gap-14 lg:grid-cols-2 lg:gap-16">
            {applications.length ? (
              <div>
                <h2 className="type-wide text-3xl text-graphite-950">{dict.applications}</h2>
                <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                  {applications.map((a) => (
                    <li key={a} className="flex items-start gap-3 border-b border-titanium-200 pb-3 text-graphite-900">
                      <CheckIcon size={20} className="mt-0.5 shrink-0 text-blue-600" />
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {documents.length ? (
              <div>
                <h2 className="type-wide text-3xl text-graphite-950">{dict.documents}</h2>
                <ul className="mt-8 space-y-3">
                  {documents.map((d) => (
                    <li key={d.id}>
                      <a
                        href={d.file.url}
                        download
                        className="group flex items-center gap-4 border border-titanium-200 p-4 transition-colors hover:border-graphite-950"
                      >
                        <span className="flex size-12 shrink-0 items-center justify-center bg-titanium-100 text-graphite-950">
                          <FileIcon size={22} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-graphite-950">{pick(locale, d.titleEn, d.titleTh)}</span>
                          <span className="mt-0.5 block font-mono text-xs uppercase text-titanium-600">
                            {d.file.fileName.split('.').pop()} · {formatBytes(d.file.sizeBytes)}
                          </span>
                        </span>
                        <span className="flex items-center gap-2 text-sm font-semibold text-blue-700">
                          <DownloadIcon size={18} />
                          <span className="hidden sm:inline">{dict.download}</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      <section id="inquiry" className="on-dark scroll-mt-24 bg-graphite-950 py-16 text-white md:py-24" aria-labelledby="product-inquiry">
        <div className="container-site grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <h2 id="product-inquiry" className="type-wide text-3xl text-white">
              {dict.productInquiryTitle}
            </h2>
            <p className="mt-4 leading-relaxed text-titanium-300">{dict.productInquiryIntro}</p>
          </div>
          <div className="on-light bg-white p-6 text-graphite-950 sm:p-10 lg:col-span-8">
            {preview ? (
              <p className="text-titanium-600">{dict.previewBanner}</p>
            ) : (
              <InquiryForm
                locale={locale}
                labels={inquiryLabels(dict)}
                sourcePath={localePath(locale, path)}
                privacyHref={`/${locale}/privacy`}
                product={{ id: product.id, label: `${product.sku} — ${name}` }}
                defaultDepartment="sales"
                defaultSubject={`${name} (${product.sku})`}
              />
            )}
          </div>
        </div>
      </section>

      {related.length ? (
        <section className="bg-titanium-50 py-16 md:py-24" aria-labelledby="related-products">
          <div className="container-site">
            <h2 id="related-products" className="type-wide text-3xl text-graphite-950">
              {dict.relatedProducts}
            </h2>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.slice(0, 3).map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} locale={locale} dict={dict} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  )
}
