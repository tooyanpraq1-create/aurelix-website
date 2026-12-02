'use client'

import Image from 'next/image'
import { useState } from 'react'
import { cx } from '@/lib/utils'

export type GalleryImage = { url: string; alt: string; width: number | null; height: number | null }

/** Product image viewer: one large image plus thumbnail buttons. Without JavaScript the first image is shown. */
export function ProductGallery({ images, label, thumbLabels, sku }: { images: GalleryImage[]; label: string; thumbLabels: string[]; sku: string }) {
  const [active, setActive] = useState(0)
  const current = images[active] ?? images[0]
  if (!current) {
    return <div className="aspect-[4/3] w-full bg-graphite-900" aria-hidden="true" />
  }
  return (
    <div role="group" aria-label={label}>
      <div className="relative aspect-[4/3] overflow-hidden bg-graphite-900">
        <Image key={current.url} src={current.url} alt={current.alt} fill loading="eager" fetchPriority={active === 0 ? 'high' : 'auto'} sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover" quality={80} />
        <span className="absolute left-4 top-4 bg-graphite-950/85 px-2.5 py-1 font-mono text-xs tracking-[0.08em] text-titanium-200">{sku}</span>
        {images.length > 1 ? (
          <span className="absolute bottom-4 right-4 bg-graphite-950/85 px-2.5 py-1 font-mono text-xs text-titanium-200" aria-hidden="true">
            {active + 1} / {images.length}
          </span>
        ) : null}
      </div>
      {images.length > 1 ? (
        <ul className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {images.map((img, i) => (
            <li key={img.url}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-pressed={i === active}
                aria-label={thumbLabels[i]}
                className={cx(
                  'relative block aspect-[4/3] w-full overflow-hidden bg-graphite-900 outline-offset-2 transition',
                  i === active ? 'ring-2 ring-blue-600 ring-offset-2' : 'opacity-70 hover:opacity-100',
                )}
              >
                <Image src={img.url} alt="" fill sizes="160px" className="object-cover" quality={70} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
