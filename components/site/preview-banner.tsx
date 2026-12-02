import Link from 'next/link'
import type { Locale } from '@/lib/i18n/config'

const STATUS_LABEL: Record<string, { en: string; th: string }> = {
  draft: { en: 'Draft', th: 'ฉบับร่าง' },
  published: { en: 'Published', th: 'เผยแพร่แล้ว' },
  unpublished: { en: 'Unpublished', th: 'ยกเลิกการเผยแพร่' },
  archived: { en: 'Archived', th: 'เก็บถาวร' },
}

/** Banner on authenticated previews so a preview is never mistaken for the live page. */
export function PreviewBanner({
  locale,
  status,
  editHref,
  switchHref,
  note,
}: {
  locale: Locale
  status: string
  editHref: string
  switchHref: string
  note?: string
}) {
  const th = locale === 'th'
  const s = STATUS_LABEL[status]
  return (
    <div role="region" aria-label={th ? 'ตัวอย่างก่อนเผยแพร่' : 'Preview'} className="on-dark border-b-2 border-blue-500 bg-blue-700 text-white">
      <div className="container-site flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2.5 text-sm">
        <p>
          <strong className="font-semibold">{th ? 'โหมดดูตัวอย่าง' : 'Preview'}</strong>
          {' · '}
          {th ? 'สถานะ' : 'Status'}: {s ? (th ? s.th : s.en) : status}
          {' · '}
          {note ?? (th ? 'หน้านี้แสดงเวอร์ชันที่บันทึกไว้ล่าสุดและไม่ปรากฏต่อผู้เยี่ยมชม' : 'This shows the latest saved version and is not visible to visitors.')}
        </p>
        <span className="flex items-center gap-4">
          <Link href={switchHref} className="underline underline-offset-4">
            {th ? 'English' : 'ภาษาไทย'}
          </Link>
          <Link href={editHref} className="bg-white px-3 py-1 font-semibold text-blue-700">
            {th ? 'กลับไปแก้ไข' : 'Back to editor'}
          </Link>
        </span>
      </div>
    </div>
  )
}
