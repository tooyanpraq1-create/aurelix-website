import type { Metadata } from 'next'
import { eq } from 'drizzle-orm'
import { SettingsEditor } from '@/components/admin/editors/settings-editor'
import { AdminPageHeader } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'
import { getMediaInfos } from '@/lib/data/admin-media'
import { db } from '@/lib/db'
import { siteSettings } from '@/lib/db/schema'

export const metadata: Metadata = { title: 'Site settings' }

export default async function SettingsPage() {
  await requirePageUser('settings:manage')
  const [s] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1)
  if (!s) throw new Error('Site settings are missing. Run the seed script.')
  const mediaInfo = await getMediaInfos([s.logoMediaId, s.defaultOgImageId, s.footerImageId])
  return (
    <>
      <AdminPageHeader title="Site settings" description="Company details, contact information and site-wide options. Administrators only." />
      <SettingsEditor
        media={mediaInfo}
        initial={{
          companyNameEn: s.companyNameEn,
          companyNameTh: s.companyNameTh,
          taglineEn: s.taglineEn,
          taglineTh: s.taglineTh,
          logoMediaId: s.logoMediaId,
          defaultOgImageId: s.defaultOgImageId,
          footerImageId: s.footerImageId,
          contactEmail: s.contactEmail,
          phone: s.phone,
          addressEn: s.addressEn,
          addressTh: s.addressTh,
          businessHoursEn: s.businessHoursEn,
          businessHoursTh: s.businessHoursTh,
          socialLinkedin: s.socialLinkedin,
          socialYoutube: s.socialYoutube,
          socialFacebook: s.socialFacebook,
          footerTextEn: s.footerTextEn,
          footerTextTh: s.footerTextTh,
          demoNoticeEn: s.demoNoticeEn,
          demoNoticeTh: s.demoNoticeTh,
          showDemoNotice: s.showDemoNotice,
          defaultLocale: s.defaultLocale,
        }}
      />
    </>
  )
}
