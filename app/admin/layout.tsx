import '../globals.css'
import type { Metadata, Viewport } from 'next'
import { fontVariables } from '../fonts'

/** The admin area is a separate root layout: no public header/footer, never indexed, never cached. */
export const metadata: Metadata = {
  title: { default: 'AURELIX Admin', template: '%s · AURELIX Admin' },
  robots: { index: false, follow: false, nocache: true },
}

export const viewport: Viewport = { themeColor: '#0b0d10', colorScheme: 'light' }

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="bg-titanium-50 text-graphite-950">{children}</body>
    </html>
  )
}
