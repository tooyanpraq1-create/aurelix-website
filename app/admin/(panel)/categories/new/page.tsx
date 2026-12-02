import type { Metadata } from 'next'
import { CategoryEditor, EMPTY_CATEGORY } from '@/components/admin/editors/category-editor'
import { AdminPageHeader } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'

export const metadata: Metadata = { title: 'New category' }

export default async function NewCategoryPage() {
  await requirePageUser('content:manage')
  return (
    <>
      <AdminPageHeader title="New category" back={{ href: '/admin/categories', label: 'All categories' }} />
      <CategoryEditor id={null} status={null} initial={EMPTY_CATEGORY} media={[]} meta={[]} productCount={0} />
    </>
  )
}
