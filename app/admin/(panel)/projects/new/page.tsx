import type { Metadata } from 'next'
import { EMPTY_PROJECT, ProjectEditor } from '@/components/admin/editors/project-editor'
import { AdminPageHeader } from '@/components/admin/ui'
import { requirePageUser } from '@/lib/auth/guard'

export const metadata: Metadata = { title: 'New project' }

export default async function NewProjectPage() {
  await requirePageUser('content:manage')
  return (
    <>
      <AdminPageHeader title="New project" back={{ href: '/admin/projects', label: 'All projects' }} />
      <ProjectEditor id={null} status={null} initial={EMPTY_PROJECT} media={[]} meta={[]} />
    </>
  )
}
