'use client'

import { createContext, useContext } from 'react'

/** Site-wide values the admin editors need for previews (company name, public address). */
export type AdminSite = { companyEn: string; companyTh: string; siteUrl: string }

const AdminSiteContext = createContext<AdminSite>({ companyEn: '', companyTh: '', siteUrl: '' })

export function AdminSiteProvider({ value, children }: { value: AdminSite; children: React.ReactNode }) {
  return <AdminSiteContext.Provider value={value}>{children}</AdminSiteContext.Provider>
}

export function useAdminSite() {
  return useContext(AdminSiteContext)
}
