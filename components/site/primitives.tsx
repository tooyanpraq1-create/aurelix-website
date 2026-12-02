import { Fragment } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { MediaRef } from '@/lib/data/media'
import type { Locale } from '@/lib/i18n/config'
import { isExternalHref, localizeHref } from '@/lib/i18n/href'
import { cx, pick } from '@/lib/utils'
import { ArrowRight, ArrowUpRight, ImageIcon } from '@/components/icons'

/**
 * Lets a short name break only between its words. Thai line breaking splits words its dictionary does not know, such
 * as transliterated names ("ออเรลิกซ์ อินดัสเทรียล"), in the middle; names are short enough to keep each word whole.
 */
export function KeepWords({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\s+/)
        .filter(Boolean)
        .map((word, i) => (
          <Fragment key={i}>
            {i > 0 ? ' ' : null}
            <span className="whitespace-nowrap">{word}</span>
          </Fragment>
        ))}
    </>
  )
}

export function Eyebrow({ children, dark = false, className }: { children: React.ReactNode; dark?: boolean; className?: string }) {
  if (!children) return null
  return (
    <p className={cx('type-label flex items-center gap-3', dark ? 'text-titanium-300' : 'text-titanium-600', className)}>
      <span aria-hidden="true" className={cx('h-px w-8 shrink-0', dark ? 'bg-blue-400' : 'bg-blue-600')} />
      <span>{children}</span>
    </p>
  )
}

type LinkButtonProps = {
  href: string
  children: React.ReactNode
  variant?: 'primary' | 'secondary' | 'ghost-dark' | 'ghost'
  className?: string
  external?: boolean
  arrow?: boolean
  download?: boolean
}

const buttonBase =
  'group inline-flex min-h-12 items-center justify-center gap-3 px-6 text-[0.95rem] font-semibold tracking-[-0.005em] transition-colors duration-200'
const buttonVariants = {
  primary: 'bg-blue-600 text-white hover:bg-blue-700',
  secondary: 'bg-graphite-950 text-white hover:bg-graphite-800',
  'ghost-dark': 'border border-white/30 text-white hover:border-white hover:bg-white/5',
  ghost: 'border border-graphite-950/20 text-graphite-950 hover:border-graphite-950',
}

export function LinkButton({ href, children, variant = 'primary', className, external, arrow = true, download }: LinkButtonProps) {
  const cls = cx(buttonBase, buttonVariants[variant], className)
  const icon = arrow ? <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5" /> : null
  if (external || download) {
    return (
      <a href={href} className={cls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...(download ? { download: true } : {})}>
        {children}
        {icon}
      </a>
    )
  }
  return (
    <Link href={href} className={cls}>
      {children}
      {icon}
    </Link>
  )
}

/** Resolves a stored href (internal "/path" or external https://) for the current language. */
export function SmartLink({
  locale,
  href,
  className,
  children,
  newTab,
  ...rest
}: { locale: Locale; href: string; className?: string; children: React.ReactNode; newTab?: boolean } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const resolved = localizeHref(locale, href)
  if (!resolved) return <span className={className}>{children}</span>
  if (isExternalHref(resolved) || resolved.startsWith('mailto:') || resolved.startsWith('tel:') || resolved.startsWith('/media/')) {
    return (
      <a href={resolved} className={className} {...(newTab || isExternalHref(resolved) ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
        {children}
      </a>
    )
  }
  return (
    <Link href={resolved} className={className} {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
      {children}
    </Link>
  )
}

export function TextLink({ locale, href, children, dark = false }: { locale: Locale; href: string; children: React.ReactNode; dark?: boolean }) {
  const resolved = localizeHref(locale, href)
  if (!resolved) return null
  const external = isExternalHref(resolved)
  return (
    <SmartLink
      locale={locale}
      href={href}
      className={cx(
        'group inline-flex items-center gap-2 border-b pb-1 text-[0.95rem] font-semibold transition-colors',
        dark ? 'border-white/30 text-white hover:border-blue-400' : 'border-graphite-950/25 text-graphite-950 hover:border-blue-600 hover:text-blue-700',
      )}
    >
      {children}
      {external ? <ArrowUpRight size={16} /> : <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />}
    </SmartLink>
  )
}

type MediaImageProps = {
  media: MediaRef | null | undefined
  locale: Locale
  alt?: string
  sizes: string
  className?: string
  fill?: boolean
  preload?: boolean
  quality?: 70 | 80
}

/** Above-the-fold (LCP) images load eagerly with high fetch priority instead of using <link rel=preload>. */
function eagerProps(eager?: boolean) {
  return eager ? ({ loading: 'eager', fetchPriority: 'high' } as const) : {}
}

export function MediaImage({ media, locale, alt, sizes, className, fill, preload, quality = 80 }: MediaImageProps) {
  if (!media || media.kind !== 'image') {
    return (
      <div className={cx('flex items-center justify-center bg-graphite-850 text-graphite-600', fill ? 'absolute inset-0' : 'aspect-[4/3] w-full', className)}>
        <ImageIcon size={36} />
      </div>
    )
  }
  const altText = alt ?? pick(locale, media.altEn, media.altTh)
  if (fill) {
    return <Image src={media.url} alt={altText} fill sizes={sizes} className={className} quality={quality} {...eagerProps(preload)} />
  }
  return (
    <Image
      src={media.url}
      alt={altText}
      width={media.width ?? 1600}
      height={media.height ?? 1000}
      sizes={sizes}
      className={className}
      quality={quality}
      {...eagerProps(preload)}
    />
  )
}

/** Markdown without raw HTML. Internal links get the current language prefix; only uploaded images are allowed. */
export function RichText({ markdown, locale, className }: { markdown: string; locale: Locale; className?: string }) {
  if (!markdown?.trim()) return null
  return (
    <div className={cx('prose-aurelix', className)}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          a: ({ href, children }) => {
            const resolved = localizeHref(locale, href ?? '')
            if (!resolved) return <span>{children}</span>
            if (isExternalHref(resolved)) {
              return (
                <a href={resolved} target="_blank" rel="noopener noreferrer">
                  {children}
                </a>
              )
            }
            return <a href={resolved}>{children}</a>
          },
          img: ({ src, alt }) => {
            const s = typeof src === 'string' ? src : ''
            if (!s.startsWith('/media/')) return null
            // eslint-disable-next-line @next/next/no-img-element
            return <img src={s} alt={alt ?? ''} loading="lazy" className="h-auto w-full" />
          },
          table: ({ children }) => (
            <div className="relative -mx-1 overflow-x-auto px-1">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {markdown}
      </Markdown>
    </div>
  )
}

export function DemoBadge({ label, className }: { label: string; className?: string }) {
  return (
    <span className={cx('type-label inline-flex items-center gap-2 border border-signal-amber/40 bg-[#fff6e5] px-2 py-1 !text-[0.6875rem] text-signal-amber', className)}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-signal-amber" />
      {label}
    </span>
  )
}

export function SectionHeading({
  eyebrow,
  heading,
  intro,
  dark = false,
  align = 'left',
  as: Tag = 'h2',
  className,
}: {
  eyebrow?: string
  heading?: string
  intro?: string
  dark?: boolean
  align?: 'left' | 'center'
  as?: 'h1' | 'h2'
  className?: string
}) {
  if (!eyebrow && !heading && !intro) return null
  return (
    <div className={cx('max-w-3xl', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow ? <Eyebrow dark={dark} className={cx('mb-5', align === 'center' && 'justify-center')}>{eyebrow}</Eyebrow> : null}
      {heading ? (
        <Tag className={cx('type-wide text-[clamp(1.75rem,3.2vw,2.75rem)]', dark ? 'text-white' : 'text-graphite-950')}>{heading}</Tag>
      ) : null}
      {intro ? <p className={cx('mt-5 text-lg leading-relaxed', dark ? 'text-titanium-300' : 'text-titanium-600')}>{intro}</p> : null}
    </div>
  )
}
