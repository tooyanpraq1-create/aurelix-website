'use client'

import { useState } from 'react'
import { saveSettingsAction } from '@/lib/actions/admin/settings'
import { ActionMessage, MediaIndexProvider, useActionRunner, useDirty, type MediaInfo } from '../editor-kit'
import { Checkbox, FormSection, LocalizedField, SelectInput, TextInput } from '../fields'
import { MediaField } from '../media-picker'

export type SettingsValue = {
  companyNameEn: string
  companyNameTh: string
  taglineEn: string
  taglineTh: string
  logoMediaId: number | null
  defaultOgImageId: number | null
  footerImageId: number | null
  contactEmail: string
  phone: string
  addressEn: string
  addressTh: string
  businessHoursEn: string
  businessHoursTh: string
  socialLinkedin: string
  socialYoutube: string
  socialFacebook: string
  footerTextEn: string
  footerTextTh: string
  demoNoticeEn: string
  demoNoticeTh: string
  showDemoNotice: boolean
  defaultLocale: 'en' | 'th'
}

export function SettingsEditor({ initial, media }: { initial: SettingsValue; media: MediaInfo[] }) {
  return (
    <MediaIndexProvider initial={media}>
      <Inner initial={initial} />
    </MediaIndexProvider>
  )
}

function Inner({ initial }: { initial: SettingsValue }) {
  const [v, setV] = useState(initial)
  const { dirty, markSaved } = useDirty(v)
  const { pending, result, run, errors } = useActionRunner()
  const set = (patch: Partial<SettingsValue>) => setV((p) => ({ ...p, ...patch }))
  const pair = (label: string, f: 'companyName' | 'tagline' | 'address' | 'businessHours' | 'footerText' | 'demoNotice', o: { max: number; multiline?: boolean; required?: boolean; help?: string; rows?: number }) => (
    <LocalizedField label={label} en={v[`${f}En`]} th={v[`${f}Th`]} onEn={(x) => set({ [`${f}En`]: x } as Partial<SettingsValue>)} onTh={(x) => set({ [`${f}Th`]: x } as Partial<SettingsValue>)} errorEn={errors[`${f}En`]} errorTh={errors[`${f}Th`]} {...o} />
  )
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        run(() => saveSettingsAction(v), { onSuccess: () => markSaved() })
      }}
      className="space-y-6"
    >
      <FormSection title="Company">
        {pair('Company name', 'companyName', { max: 120, required: true })}
        {pair('Tagline', 'tagline', { max: 160 })}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <MediaField label="Logo (optional)" value={v.logoMediaId} onChange={(x) => set({ logoMediaId: x })} error={errors.logoMediaId} help="Used in structured data for search engines. The header uses the built-in wordmark." />
          <MediaField label="Default sharing image" value={v.defaultOgImageId} onChange={(x) => set({ defaultOgImageId: x })} error={errors.defaultOgImageId} help="Used when a page has no image of its own. 1200×630 recommended." />
          <MediaField label="Footer image" value={v.footerImageId} onChange={(x) => set({ footerImageId: x })} error={errors.footerImageId} />
        </div>
      </FormSection>
      <FormSection title="Contact details" description="Shown on the contact page, in the footer and in structured data.">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextInput label="Display email" type="email" value={v.contactEmail} onChange={(x) => set({ contactEmail: x })} error={errors.contactEmail} max={200} />
          <TextInput label="Phone" value={v.phone} onChange={(x) => set({ phone: x })} error={errors.phone} max={60} />
        </div>
        {pair('Address', 'address', { max: 400, multiline: true, rows: 3, help: 'One line per address line.' })}
        {pair('Business hours', 'businessHours', { max: 160, multiline: true, rows: 2 })}
      </FormSection>
      <FormSection title="Social media" description="Full https:// addresses. Leave empty to hide the icon.">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <TextInput label="LinkedIn" value={v.socialLinkedin} onChange={(x) => set({ socialLinkedin: x })} error={errors.socialLinkedin} placeholder="https://" mono />
          <TextInput label="YouTube" value={v.socialYoutube} onChange={(x) => set({ socialYoutube: x })} error={errors.socialYoutube} placeholder="https://" mono />
          <TextInput label="Facebook" value={v.socialFacebook} onChange={(x) => set({ socialFacebook: x })} error={errors.socialFacebook} placeholder="https://" mono />
        </div>
      </FormSection>
      <FormSection title="Footer and notices">
        {pair('Footer text', 'footerText', { max: 500, multiline: true, rows: 3 })}
        <Checkbox
          label="Show the demonstration notice at the top of every page"
          checked={v.showDemoNotice}
          onChange={(x) => set({ showDemoNotice: x })}
          help="Keep this on while the site contains fictional demonstration content."
        />
        {pair('Demonstration notice', 'demoNotice', { max: 300, multiline: true, rows: 2 })}
      </FormSection>
      <FormSection title="Language">
        <SelectInput
          label="Default language"
          value={v.defaultLocale}
          onChange={(x) => set({ defaultLocale: x === 'th' ? 'th' : 'en' })}
          options={[
            { value: 'en', label: 'English' },
            { value: 'th', label: 'Thai (ไทย)' },
          ]}
          help="Visitors who open the site without a language in the address are sent here."
          className="max-w-xs"
        />
      </FormSection>
      <div className="adm-card sticky bottom-0 z-10 flex flex-wrap items-center gap-4 px-5 py-4">
        <button type="submit" className="adm-btn adm-btn-primary" disabled={pending}>
          {pending ? 'Saving…' : 'Save settings'}
        </button>
        {dirty && !pending ? <span className="text-[0.8rem] font-medium text-signal-amber">Unsaved changes</span> : null}
        <ActionMessage result={result} />
      </div>
    </form>
  )
}
