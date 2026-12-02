import type { Metadata } from 'next'
import Link from 'next/link'
import { asc, eq } from 'drizzle-orm'
import { ReorderButtons } from '@/components/admin/reorder-buttons'
import { AdminPageHeader, EmptyState, MediaThumb, Notice, StatusBadge } from '@/components/admin/ui'
import { PlusIcon } from '@/components/icons'
import { requirePageUser } from '@/lib/auth/guard'
import { db } from '@/lib/db'
import { media, projects } from '@/lib/db/schema'
import { mediaUrl } from '@/lib/storage'
import { formatDateTime } from '@/lib/utils'

export const metadata: Metadata = { title: 'Projects' }

export default async function ProjectsAdminPage({ searchParams }: PageProps<'/admin/projects'>) {
  await requirePageUser('content:manage')
  const sp = await searchParams
  const rows = await db
    .select({ id: projects.id, title: projects.titleEn, industry: projects.industryEn, year: projects.year, status: projects.status, updatedAt: projects.updatedAt, key: media.storageKey, slug: projects.slug })
    .from(projects)
    .leftJoin(media, eq(media.id, projects.coverImageId))
    .orderBy(asc(projects.sort), asc(projects.id))
  return (
    <>
      <AdminPageHeader
        title="Projects"
        description="Reference projects (demonstration case studies). The order here is the order on the website."
        actions={
          <Link href="/admin/projects/new" className="adm-btn adm-btn-primary">
            <PlusIcon size={16} /> New project
          </Link>
        }
      />
      {sp.deleted ? (
        <div className="mb-5">
          <Notice tone="success">The project was deleted.</Notice>
        </div>
      ) : null}
      {rows.length === 0 ? (
        <EmptyState title="No projects yet" action={<Link href="/admin/projects/new" className="adm-btn adm-btn-primary">New project</Link>} />
      ) : (
        <div className="adm-card relative overflow-x-auto">
          <table className="adm-table min-w-[44rem]">
            <caption className="sr-only">Projects in website order</caption>
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Project</th>
                <th scope="col">Industry</th>
                <th scope="col">Status</th>
                <th scope="col">Updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p, i) => (
                <tr key={p.id}>
                  <td className="w-28">
                    <ReorderButtons kind="project" id={p.id} label={p.title} first={i === 0} last={i === rows.length - 1} />
                  </td>
                  <td>
                    <div className="flex items-center gap-3">
                      <MediaThumb url={p.key ? mediaUrl(p.key) : null} size={44} />
                      <div>
                        <Link href={`/admin/projects/${p.id}`} className="adm-link font-semibold text-graphite-950">
                          {p.title}
                        </Link>
                        <p className="font-mono text-[0.7rem] text-titanium-600">/projects/{p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    {p.industry}
                    {p.year ? <span className="text-titanium-600"> · {p.year}</span> : null}
                  </td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="whitespace-nowrap text-[0.8rem] text-titanium-600">{formatDateTime(p.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
