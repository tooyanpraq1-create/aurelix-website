'use client'

import { moveCategoryAction } from '@/lib/actions/admin/categories'
import { moveProjectAction } from '@/lib/actions/admin/projects'
import { moveArticleCategoryAction } from '@/lib/actions/admin/articles'
import { MoveDownIcon, MoveUpIcon } from '@/components/icons'
import { useActionRunner } from './editor-kit'

const ACTIONS = { category: moveCategoryAction, project: moveProjectAction, articleCategory: moveArticleCategoryAction }

/** Up/down buttons for list ordering. Each click is saved immediately and reflected on the website. */
export function ReorderButtons({ kind, id, label, first, last }: { kind: keyof typeof ACTIONS; id: number; label: string; first: boolean; last: boolean }) {
  const { pending, result, run } = useActionRunner()
  const action = ACTIONS[kind]
  return (
    <span className="inline-flex items-center gap-1">
      <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={first || pending} onClick={() => run(() => action(id, -1))}>
        <MoveUpIcon size={16} />
        <span className="sr-only">Move {label} up</span>
      </button>
      <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={last || pending} onClick={() => run(() => action(id, 1))}>
        <MoveDownIcon size={16} />
        <span className="sr-only">Move {label} down</span>
      </button>
      {result && !result.ok ? (
        <span role="alert" className="adm-error">
          {result.message}
        </span>
      ) : null}
    </span>
  )
}
