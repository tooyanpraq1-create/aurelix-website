import type { PublicSettings } from '@/lib/data/public'
import type { Locale } from '@/lib/i18n/config'
import type { Dictionary } from '@/lib/i18n/dictionary'
import { lines, pick } from '@/lib/utils'
import { ClockIcon, MailIcon, PhoneIcon, PinIcon } from '@/components/icons'
import { KeepWords } from './primitives'

/** Company contact block driven entirely by Site settings. */
export function ContactDetails({ settings, locale, dict }: { settings: PublicSettings; locale: Locale; dict: Dictionary }) {
  const company = pick(locale, settings.companyNameEn, settings.companyNameTh)
  const address = lines(pick(locale, settings.addressEn, settings.addressTh))
  const hours = lines(pick(locale, settings.businessHoursEn, settings.businessHoursTh))
  const rows = [
    address.length
      ? {
          icon: PinIcon,
          label: dict.address,
          content: (
            <address className="not-italic">
              {address.map((l, i) => (
                <span key={i} className="block">
                  {l}
                </span>
              ))}
            </address>
          ),
        }
      : null,
    settings.phone
      ? {
          icon: PhoneIcon,
          label: dict.phone,
          content: (
            <a href={`tel:${settings.phone.replace(/[^+0-9]/g, '')}`} className="underline-offset-4 hover:underline">
              {settings.phone}
            </a>
          ),
        }
      : null,
    settings.contactEmail
      ? {
          icon: MailIcon,
          label: dict.email,
          content: (
            <a href={`mailto:${settings.contactEmail}`} className="break-all underline-offset-4 hover:underline">
              {settings.contactEmail}
            </a>
          ),
        }
      : null,
    hours.length
      ? {
          icon: ClockIcon,
          label: dict.hours,
          content: (
            <span>
              {hours.map((l, i) => (
                <span key={i} className="block">
                  {l}
                </span>
              ))}
            </span>
          ),
        }
      : null,
  ].filter((r): r is NonNullable<typeof r> => r !== null)

  return (
    <div className="on-dark bg-graphite-950 p-8 text-titanium-200 md:p-10">
      <p className="type-label text-titanium-400">{dict.contact}</p>
      <h3 className="type-wide mt-4 text-2xl text-white">
        <KeepWords text={company} />
      </h3>
      <dl className="mt-8 space-y-7">
        {rows.map((r) => (
          // A <div> inside <dl> may only hold the <dt>/<dd> pair, so the icon sits inside the <dt>.
          <div key={r.label} className="relative pl-9">
            <dt className="type-label !text-[0.6875rem] text-titanium-500">
              <r.icon size={20} className="absolute left-0 top-0.5 text-blue-400" />
              {r.label}
            </dt>
            <dd className="mt-1.5 leading-relaxed text-titanium-100">{r.content}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
