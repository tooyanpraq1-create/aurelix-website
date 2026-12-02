import { notFound } from 'next/navigation'

/**
 * Any unknown path below a language prefix renders the localized 404 page (HTTP 404). Throwing from
 * generateMetadata as well makes Next use the not-found boundary's metadata (the localized page title).
 */
export function generateMetadata(): never {
  notFound()
}

export default function CatchAll() {
  notFound()
}
