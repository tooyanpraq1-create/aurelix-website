'use client'

import { useEffect } from 'react'
import { useParams } from 'next/navigation'
import { ErrorView } from '@/components/site/error-view'

export default function PublicError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const params = useParams<{ locale?: string }>()
  useEffect(() => {
    console.error(error)
  }, [error])
  return <ErrorView locale={params.locale === 'th' ? 'th' : 'en'} onRetry={reset} digest={error.digest} />
}
