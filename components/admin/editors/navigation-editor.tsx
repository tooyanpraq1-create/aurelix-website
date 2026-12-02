'use client'

import { useId, useState } from 'react'
import { saveMenuAction } from '@/lib/actions/admin/navigation'
import { MoveDownIcon, MoveUpIcon, PlusIcon, TrashIcon } from '@/components/icons'
import { cx } from '@/lib/utils'
import { ActionMessage, ConfirmButton, move, newKey, useActionRunner, useDirty } from '../editor-kit'
import { Checkbox, SelectInput, TextInput } from '../fields'

export type NavItemValue = {
  key: string
  labelEn: string
  labelTh: string
  linkType: 'internal' | 'external'
  href: string
  openInNewTab: boolean
  visible: boolean
  children: NavItemValue[]
}

const blank = (): NavItemValue => ({ key: newKey('nav'), labelEn: '', labelTh: '', linkType: 'internal', href: '/', openInNewTab: false, visible: true, children: [] })

export function NavigationEditor({ menu, title, description, initial, suggestions }: { menu: 'header' | 'footer'; title: string; description: string; initial: NavItemValue[]; suggestions: string[] }) {
  const [items, setItems] = useState(initial)
  const { dirty, markSaved } = useDirty(items)
  const { pending, result, run, errors } = useActionRunner()
  const listId = useId()
  const strip = (list: NavItemValue[]): unknown[] => list.map(({ key: _k, children, ...rest }) => ({ ...rest, children: strip(children) }))
  return (
    <section className="adm-card" aria-labelledby={`${listId}-h`}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-titanium-200 px-5 py-4">
        <div>
          <h2 id={`${listId}-h`} className="text-[0.95rem] font-semibold">
            {title}
          </h2>
          <p className="adm-help mt-0.5 !text-[0.8rem]">{description}</p>
        </div>
        <div className="flex items-center gap-3">
          {dirty ? <span className="text-[0.8rem] font-medium text-signal-amber">Unsaved changes</span> : null}
          <button type="button" className="adm-btn adm-btn-primary" disabled={pending} onClick={() => run(() => saveMenuAction(menu, strip(items)), { onSuccess: () => markSaved() })}>
            {pending ? 'Saving…' : 'Save menu'}
          </button>
        </div>
      </div>
      <div className="space-y-3 p-5">
        <ActionMessage result={result} />
        <datalist id={`${listId}-paths`}>
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        {items.length === 0 ? <p className="text-sm text-titanium-600">This menu is empty.</p> : null}
        <ol className="space-y-3">
          {items.map((it, i) => (
            <li key={it.key} className={cx('border border-titanium-200', !it.visible && 'bg-titanium-50')}>
              <ItemFields
                item={it}
                path={`${i}`}
                errors={errors}
                listId={`${listId}-paths`}
                index={i}
                count={items.length}
                onChange={(next) => setItems(items.map((x, j) => (j === i ? next : x)))}
                onMove={(d) => setItems(move(items, i, d))}
                onRemove={() => setItems(items.filter((_, j) => j !== i))}
              />
              <div className="border-t border-titanium-100 bg-titanium-50/60 py-3 pl-6 pr-3 sm:pl-10">
                {it.children.length ? (
                  <ol className="mb-3 space-y-3" aria-label={`Sub-items of ${it.labelEn || 'item ' + (i + 1)}`}>
                    {it.children.map((c, j) => (
                      <li key={c.key} className={cx('border border-titanium-200 bg-white', !c.visible && 'bg-titanium-50')}>
                        <ItemFields
                          item={c}
                          path={`${i}.children.${j}`}
                          errors={errors}
                          listId={`${listId}-paths`}
                          index={j}
                          count={it.children.length}
                          child
                          onChange={(next) => setItems(items.map((x, k) => (k === i ? { ...x, children: x.children.map((y, l) => (l === j ? next : y)) } : x)))}
                          onMove={(d) => setItems(items.map((x, k) => (k === i ? { ...x, children: move(x.children, j, d) } : x)))}
                          onRemove={() => setItems(items.map((x, k) => (k === i ? { ...x, children: x.children.filter((_, l) => l !== j) } : x)))}
                        />
                      </li>
                    ))}
                  </ol>
                ) : null}
                <button
                  type="button"
                  className="adm-btn adm-btn-ghost adm-btn-sm"
                  disabled={it.children.length >= 12}
                  onClick={() => setItems(items.map((x, k) => (k === i ? { ...x, children: [...x.children, blank()] } : x)))}
                >
                  <PlusIcon size={15} /> Add sub-item to “{it.labelEn || `item ${i + 1}`}”
                </button>
              </div>
            </li>
          ))}
        </ol>
        <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm" disabled={items.length >= 12} onClick={() => setItems([...items, blank()])}>
          <PlusIcon size={16} /> Add menu item
        </button>
      </div>
    </section>
  )
}

function ItemFields({
  item,
  path,
  errors,
  listId,
  index,
  count,
  child,
  onChange,
  onMove,
  onRemove,
}: {
  item: NavItemValue
  path: string
  errors: Record<string, string>
  listId: string
  index: number
  count: number
  child?: boolean
  onChange: (next: NavItemValue) => void
  onMove: (delta: number) => void
  onRemove: () => void
}) {
  const set = (patch: Partial<NavItemValue>) => onChange({ ...item, ...patch })
  const name = item.labelEn || `${child ? 'sub-item' : 'item'} ${index + 1}`
  return (
    <div className="p-3">
      <div className="mb-2 flex flex-wrap items-center gap-1">
        <span className="mr-2 font-mono text-[0.7rem] uppercase tracking-[0.1em] text-titanium-600">
          {child ? 'Sub-item' : 'Item'} {index + 1}
          {!item.visible ? ' · hidden' : ''}
        </span>
        <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={index === 0} onClick={() => onMove(-1)}>
          <MoveUpIcon size={16} />
          <span className="sr-only">Move {name} up</span>
        </button>
        <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={index === count - 1} onClick={() => onMove(1)}>
          <MoveDownIcon size={16} />
          <span className="sr-only">Move {name} down</span>
        </button>
        <span className="ml-auto">
          {item.children.length ? (
            <ConfirmButton size="sm" tone="secondary" label={<><TrashIcon size={15} /> Remove</>} confirmLabel={`Remove with ${item.children.length} sub-item${item.children.length === 1 ? '' : 's'}`} onConfirm={onRemove} />
          ) : (
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm text-signal-red" onClick={onRemove}>
              <TrashIcon size={15} /> Remove<span className="sr-only"> {name}</span>
            </button>
          )}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_10rem_minmax(0,1.4fr)]">
        <TextInput label="Label · EN" value={item.labelEn} onChange={(x) => set({ labelEn: x })} error={errors[`${path}.labelEn`]} required max={40} />
        <TextInput label="Label · TH" value={item.labelTh} onChange={(x) => set({ labelTh: x })} error={errors[`${path}.labelTh`]} max={40} lang="th" />
        <SelectInput
          label="Link type"
          value={item.linkType}
          onChange={(x) => set({ linkType: x as 'internal' | 'external', href: x === 'external' && item.href.startsWith('/') ? 'https://' : x === 'internal' && !item.href.startsWith('/') ? '/' : item.href })}
          options={[
            { value: 'internal', label: 'Website page' },
            { value: 'external', label: 'External site' },
          ]}
        />
        <div>
          <label className="adm-label mb-1.5" htmlFor={`${listId}-${path}-href`}>
            Link<span className="ml-0.5 text-signal-red" aria-hidden="true">*</span>
          </label>
          <input
            id={`${listId}-${path}-href`}
            className="adm-input font-mono text-[0.85rem]"
            value={item.href}
            onChange={(e) => set({ href: e.target.value })}
            list={item.linkType === 'internal' ? listId : undefined}
            aria-invalid={errors[`${path}.href`] ? true : undefined}
            aria-describedby={errors[`${path}.href`] ? `${listId}-${path}-href-err` : undefined}
            placeholder={item.linkType === 'internal' ? '/products' : 'https://'}
          />
          {errors[`${path}.href`] ? (
            <p id={`${listId}-${path}-href-err`} className="adm-error mt-1.5">
              {errors[`${path}.href`]}
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
        <Checkbox label="Visible" checked={item.visible} onChange={(v) => set({ visible: v })} />
        <Checkbox label="Open in a new tab" checked={item.openInNewTab} onChange={(v) => set({ openInNewTab: v })} />
      </div>
      {errors[path] ? <p className="adm-error mt-2">{errors[path]}</p> : null}
    </div>
  )
}
