import { getDictionary } from '@/lib/i18n/dictionary'
import { LocalizedNotFound, type NotFoundStrings } from './not-found-client'

function strings(locale: 'en' | 'th'): NotFoundStrings {
  const d = getDictionary(locale)
  return {
    title: d.notFoundTitle,
    body: d.notFoundBody,
    backHome: d.backHome,
    search: d.search,
    searchSite: d.searchSite,
    searchPlaceholder: d.searchPlaceholder,
    products: d.allProducts,
    contact: d.contactUs,
  }
}

/** 404 view. not-found files receive no params, so the client part reads the language from the URL. */
export function NotFoundView() {
  return <LocalizedNotFound strings={{ en: strings('en'), th: strings('th') }} />
}
