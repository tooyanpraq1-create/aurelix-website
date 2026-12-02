import { describe, expect, it } from 'vitest'
import { autoTitle, SEO_LIMITS, seoDescription, seoTitle, thaiCoverage, visibleLength, type SeoSource } from '@/lib/seo/effective'

const company = { en: 'AURELIX Industrial Systems', th: 'ออเรลิกซ์ อินดัสเทรียล ซิสเต็มส์' }
const base: SeoSource = {
  nameEn: 'Wall-Mount Enclosure',
  nameTh: 'ตู้ติดผนัง',
  seoTitleEn: '',
  seoTitleTh: '',
  seoDescriptionEn: '',
  seoDescriptionTh: '',
  textEn: 'Powder-coated steel enclosure for control equipment.',
  textTh: 'ตู้เหล็กพ่นสีฝุ่นสำหรับอุปกรณ์ควบคุม',
}

describe('visibleLength', () => {
  it('counts Latin text by characters', () => {
    expect(visibleLength('Control panel')).toBe(13)
  })
  it('does not count Thai vowel and tone marks that combine with a consonant', () => {
    // "ตู้" = consonant + vowel mark + tone mark: one visible character.
    expect(visibleLength('ตู้')).toBe(1)
    expect(visibleLength('ตู้ไฟฟ้า')).toBeLessThan('ตู้ไฟฟ้า'.length)
  })
})

describe('autoTitle', () => {
  it('uses "name (qualifier) | company" when it fits', () => {
    expect(autoTitle('Enclosure', company.en, 'AX-1')).toBe('Enclosure (AX-1) | AURELIX Industrial Systems')
  })
  it('drops the qualifier, then the company, when the title would be too long', () => {
    const name = 'AX-WM Wall-Mount Steel Enclosure' // 32 characters
    const t = autoTitle(name, company.en, 'AX-WM-0608')
    expect(visibleLength(t)).toBeLessThanOrEqual(SEO_LIMITS.titleMax)
    expect(t).toBe('AX-WM Wall-Mount Steel Enclosure (AX-WM-0608)')
  })
  it('falls back to the bare name when nothing else fits', () => {
    const name = 'A very long article headline that is already longer than sixty characters'
    expect(autoTitle(name, company.en)).toBe(name)
  })
})

describe('seoTitle / seoDescription', () => {
  it('prefers the custom SEO fields', () => {
    const src = { ...base, seoTitleEn: 'Custom title', seoDescriptionEn: 'Custom description' }
    expect(seoTitle('en', src, company)).toBe('Custom title')
    expect(seoDescription('en', src)).toBe('Custom description')
  })
  it('builds the title from the name and uses the summary when the SEO fields are empty', () => {
    expect(seoTitle('en', base, company)).toBe('Wall-Mount Enclosure | AURELIX Industrial Systems')
    expect(seoDescription('en', base)).toBe(base.textEn)
  })
  it('uses Thai text for Thai visitors and falls back to English when Thai is missing', () => {
    expect(seoTitle('th', base, company)).toBe('ตู้ติดผนัง | ออเรลิกซ์ อินดัสเทรียล ซิสเต็มส์')
    expect(seoDescription('th', { ...base, textTh: '' })).toBe(base.textEn)
  })
})

describe('thaiCoverage', () => {
  it('reports Thai as present when written in Thai', () => {
    expect(thaiCoverage(base)).toEqual({ title: true, description: true })
  })
  it('reports Thai as missing when only an English SEO title exists', () => {
    expect(thaiCoverage({ ...base, seoTitleEn: 'English only' }).title).toBe(false)
  })
})
