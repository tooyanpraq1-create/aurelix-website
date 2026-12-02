import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { clientIpFrom } from '@/lib/auth/client-ip'
import { safeNext } from '@/lib/auth/safe-next'
import { isExternalHref, localizeHref } from '@/lib/i18n/href'
import { isSafeHref } from '@/lib/sections'
import { RichText } from '@/components/site/primitives'

describe('safeNext (post-login redirect)', () => {
  it('allows admin pages and draft previews', () => {
    expect(safeNext('/admin/products/3')).toBe('/admin/products/3')
    expect(safeNext('/admin/inquiries?status=new')).toBe('/admin/inquiries?status=new')
    expect(safeNext('/th/preview/product/12')).toBe('/th/preview/product/12')
  })
  it('rejects anything that could leave the site or loop', () => {
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', '/admin/login', '/en/products', 'javascript:alert(1)', '/admin/../x', '/admin\u0000', null, 42]) {
      expect(safeNext(bad)).toBe('/admin')
    }
  })
})

describe('clientIpFrom (X-Forwarded-For handling)', () => {
  it('uses the address added by the trusted proxy, not one supplied by the client', () => {
    expect(clientIpFrom('6.6.6.6, 203.0.113.9', null, '1')).toBe('203.0.113.9')
    expect(clientIpFrom('6.6.6.6, 203.0.113.9, 10.0.0.2', null, '2')).toBe('203.0.113.9')
  })
  it('falls back sensibly when the header is missing or the setting is invalid', () => {
    expect(clientIpFrom(null, '198.51.100.4', '1')).toBe('198.51.100.4')
    expect(clientIpFrom(null, null, '1')).toBe('unknown')
    expect(clientIpFrom('203.0.113.9', null, 'not-a-number')).toBe('203.0.113.9')
    expect(clientIpFrom('203.0.113.9', null, '5')).toBe('203.0.113.9')
  })
})

describe('links', () => {
  it('adds the language prefix to internal links and keeps safe external links', () => {
    expect(localizeHref('th', '/products')).toBe('/th/products')
    expect(localizeHref('en', '/')).toBe('/en')
    expect(localizeHref('en', 'https://example.com/a')).toBe('https://example.com/a')
    expect(isExternalHref('https://example.com')).toBe(true)
  })
  it('drops dangerous or protocol-relative links', () => {
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', '//evil.example', 'http://insecure.example', 'vbscript:x']) {
      expect(localizeHref('en', bad)).toBeNull()
    }
  })
  it('validates links stored in sections', () => {
    expect(isSafeHref('/contact?type=product#form')).toBe(true)
    expect(isSafeHref('mailto:sales@example.com')).toBe(true)
    expect(isSafeHref('javascript:alert(1)')).toBe(false)
    expect(isSafeHref('/products" onmouseover="x')).toBe(false)
  })
})

describe('RichText (Markdown rendering)', () => {
  it('does not render raw HTML, script or unsafe links', () => {
    const html = renderToStaticMarkup(
      <RichText locale="en" markdown={'Hello <script>alert(1)</script> <img src=x onerror=alert(1)>\n\n[bad](javascript:alert(1)) [ok](/contact) ![x](https://evil.example/track.png)'} />,
    )
    expect(html).not.toContain('<script')
    expect(html).not.toContain('onerror')
    expect(html).not.toContain('javascript:')
    expect(html).not.toContain('evil.example')
    expect(html).toContain('href="/en/contact"')
  })
})
