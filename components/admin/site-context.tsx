'use client'

import { createContext, useContext } from 'react'
import { DOCUMENT_LIMIT_MAX, IMAGE_LIMIT_MAX, type UploadLimits } from '@/lib/runtime-env'

/** Site-wide values the admin editors need: company name and public address for previews, upload limits. */
export type AdminSite = { companyEn: string; companyTh: string; siteUrl: string; uploadLimits: UploadLimits }

const AdminSiteContext = createContext<AdminSite>({
  companyEn: '',
  companyTh: '',
  siteUrl: '',
  uploadLimits: { imageBytes: IMAGE_LIMIT_MAX, documentBytes: DOCUMENT_LIMIT_MAX },
})

export function AdminSiteProvider({ value, children }: { value: AdminSite; children: React.ReactNode }) {
  return <AdminSiteContext.Provider value={value}>{children}</AdminSiteContext.Provider>
}

export function useAdminSite() {
  return useContext(AdminSiteContext)
}
