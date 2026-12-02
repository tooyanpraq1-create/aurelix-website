'use client'

import { useId, useState } from 'react'
import { ChevronDown, EyeIcon, EyeOffIcon, MoveDownIcon, MoveUpIcon, PlusIcon, TrashIcon } from '@/components/icons'
import { defaultContent, emptyItem, getSectionDef, SECTION_DEFS, type FieldDef } from '@/lib/sections'
import { cx, type LText } from '@/lib/utils'
import { ConfirmButton, move, newKey } from './editor-kit'
import { LocalizedField, SelectInput, TextInput } from './fields'
import { ItemPicker, type PickOption } from './item-picker'
import { MediaField } from './media-picker'

export type EditableSection = { key: string; id: number | null; type: string; visible: boolean; content: Record<string, unknown> }
export type PickerOptions = { products: PickOption[]; categories: PickOption[]; projects: PickOption[] }

/**
 * Editor for a page's controlled sections. Editors can add predefined section types, edit their fields,
 * reorder them, hide them and remove them — there is intentionally no free-form layout builder.
 */
export function SectionList({
  sections,
  onChange,
  errors,
  options,
  allowedTypes,
}: {
  sections: EditableSection[]
  onChange: (next: EditableSection[]) => void
  errors: Record<string, string>
  options: PickerOptions
  allowedTypes?: string[]
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [addType, setAddType] = useState('')
  const addId = useId()
  const types = SECTION_DEFS.filter((d) => !allowedTypes || allowedTypes.includes(d.type))

  const update = (index: number, patch: Partial<EditableSection>) => onChange(sections.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  const hasError = (index: number) => Object.keys(errors).some((k) => k === `sections.${index}` || k.startsWith(`sections.${index}.`))

  return (
    <div className="space-y-3">
      {sections.length === 0 ? <p className="border border-dashed border-titanium-300 bg-white px-4 py-8 text-center text-sm text-titanium-600">This page has no sections yet.</p> : null}
      <ol className="space-y-3">
        {sections.map((s, i) => {
          const def = getSectionDef(s.type)
          const expanded = open[s.key] ?? hasError(i)
          const bodyId = `section-body-${s.key}`
          const summary = sectionSummary(s)
          return (
            <li key={s.key} className={cx('adm-card', hasError(i) && 'border-signal-red', !s.visible && 'bg-titanium-50')}>
              <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={bodyId}
                  onClick={() => setOpen((o) => ({ ...o, [s.key]: !expanded }))}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <ChevronDown size={18} className={cx('shrink-0 text-titanium-600 transition-transform', expanded && 'rotate-180')} />
                  <span className="font-mono text-[0.72rem] text-titanium-600">{String(i + 1).padStart(2, '0')}</span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-graphite-950">
                      {def?.label ?? s.type}
                      {!s.visible ? <span className="ml-2 font-mono text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-signal-amber">Hidden</span> : null}
                      {hasError(i) ? <span className="ml-2 font-mono text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-signal-red">Needs attention</span> : null}
                    </span>
                    {summary ? <span className="block truncate text-[0.8rem] text-titanium-600">{summary}</span> : null}
                  </span>
                </button>
                <div className="flex items-center gap-1">
                  <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" aria-pressed={!s.visible} onClick={() => update(i, { visible: !s.visible })}>
                    {s.visible ? <EyeIcon size={17} /> : <EyeOffIcon size={17} />}
                    <span className="sr-only">
                      {s.visible ? 'Hide' : 'Show'} section {i + 1} ({def?.label}) on the website
                    </span>
                  </button>
                  <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={i === 0} onClick={() => onChange(move(sections, i, -1))}>
                    <MoveUpIcon size={17} />
                    <span className="sr-only">Move section {i + 1} up</span>
                  </button>
                  <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={i === sections.length - 1} onClick={() => onChange(move(sections, i, 1))}>
                    <MoveDownIcon size={17} />
                    <span className="sr-only">Move section {i + 1} down</span>
                  </button>
                  <ConfirmButton
                    size="sm"
                    tone="secondary"
                    className="adm-btn-icon border-transparent text-signal-red"
                    label={
                      <>
                        <TrashIcon size={16} />
                        <span className="sr-only">Remove section {i + 1}</span>
                      </>
                    }
                    confirmLabel="Remove"
                    onConfirm={() => onChange(sections.filter((_, j) => j !== i))}
                  />
                </div>
              </div>
              {errors[`sections.${i}`] ? <p className="adm-error px-4 pb-2">{errors[`sections.${i}`]}</p> : null}
              <div id={bodyId} hidden={!expanded} className="space-y-5 border-t border-titanium-200 px-4 py-5">
                {def ? <p className="adm-help -mt-1">{def.description}</p> : null}
                {def ? (
                  <FieldsEditor fields={def.fields} value={s.content} onChange={(content) => update(i, { content })} errors={errors} prefix={`sections.${i}`} options={options} />
                ) : (
                  <p className="adm-error">Unknown section type “{s.type}”.</p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      <div className="adm-card flex flex-wrap items-end gap-3 border-dashed p-4">
        <div className="min-w-[16rem] flex-1">
          <label htmlFor={addId} className="adm-label mb-1.5">
            Add a section
          </label>
          <select id={addId} className="adm-input" value={addType} onChange={(e) => setAddType(e.target.value)}>
            <option value="">Choose a section type…</option>
            {types.map((d) => (
              <option key={d.type} value={d.type}>
                {d.label} — {d.description}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="adm-btn adm-btn-secondary"
          disabled={!addType || sections.length >= 30}
          onClick={() => {
            const key = newKey('section')
            onChange([...sections, { key, id: null, type: addType, visible: true, content: defaultContent(addType) }])
            setOpen((o) => ({ ...o, [key]: true }))
            setAddType('')
          }}
        >
          <PlusIcon size={16} />
          Add section at the end
        </button>
      </div>
    </div>
  )
}

function sectionSummary(s: EditableSection) {
  const c = s.content as Record<string, unknown>
  const text = (v: unknown) => (v && typeof v === 'object' && 'en' in (v as object) ? (v as LText).en : typeof v === 'string' ? v : '')
  const parts = [text(c.heading) || text(c.eyebrow)]
  if (Array.isArray(c.items)) parts.push(`${c.items.length} item${c.items.length === 1 ? '' : 's'}`)
  for (const k of ['productIds', 'categoryIds', 'projectIds'] as const) if (Array.isArray(c[k]) && (c[k] as unknown[]).length) parts.push(`${(c[k] as unknown[]).length} selected`)
  return parts.filter(Boolean).join(' · ')
}

/* ───────────── generic field renderer driven by lib/sections.ts ───────────── */

function FieldsEditor({
  fields,
  value,
  onChange,
  errors,
  prefix,
  options,
}: {
  fields: FieldDef[]
  value: Record<string, unknown>
  onChange: (next: Record<string, unknown>) => void
  errors: Record<string, string>
  prefix: string
  options: PickerOptions
}) {
  const set = (name: string, v: unknown) => onChange({ ...value, [name]: v })
  return (
    <>
      {fields.map((f) => (
        <FieldEditor key={f.name} field={f} value={value[f.name]} onChange={(v) => set(f.name, v)} errors={errors} path={`${prefix}.${f.name}`} options={options} />
      ))}
    </>
  )
}

function FieldEditor({
  field,
  value,
  onChange,
  errors,
  path,
  options,
}: {
  field: FieldDef
  value: unknown
  onChange: (v: unknown) => void
  errors: Record<string, string>
  path: string
  options: PickerOptions
}) {
  const err = errors[path]
  switch (field.kind) {
    case 'text':
    case 'textarea':
    case 'markdown': {
      const v = (value as LText) ?? { en: '', th: '' }
      return (
        <LocalizedField
          label={field.label}
          en={v.en ?? ''}
          th={v.th ?? ''}
          onEn={(x) => onChange({ ...v, en: x })}
          onTh={(x) => onChange({ ...v, th: x })}
          errorEn={errors[`${path}.en`] ?? err}
          errorTh={errors[`${path}.th`]}
          required={field.required}
          max={field.max}
          multiline={field.kind === 'textarea'}
          markdown={field.kind === 'markdown'}
          rows={field.kind === 'markdown' ? 8 : 3}
          help={field.help}
        />
      )
    }
    case 'plain':
      return <TextInput label={field.label} value={String(value ?? '')} onChange={onChange} error={err} required={field.required} max={field.max} help={field.help} className="max-w-md" />
    case 'href':
      return (
        <TextInput
          label={field.label}
          value={String(value ?? '')}
          onChange={onChange}
          error={err}
          required={field.required}
          mono
          className="max-w-xl"
          placeholder="/products or https://…"
          help={field.help ?? 'Internal page: start with “/” (e.g. /contact). The language prefix is added automatically. External site: full https:// address.'}
        />
      )
    case 'image':
      return <MediaField label={field.label} value={typeof value === 'number' ? value : null} onChange={onChange} error={err} required={field.required} help={field.help} />
    case 'number':
      return (
        <TextInput
          label={field.label}
          type="number"
          value={String(value ?? '')}
          onChange={(x) => onChange(x === '' ? (field.min ?? 0) : Number(x))}
          error={err}
          help={field.min !== undefined && field.max !== undefined ? `Between ${field.min} and ${field.max}.` : field.help}
          className="max-w-[10rem]"
        />
      )
    case 'select':
      return <SelectInput label={field.label} value={String(value ?? '')} onChange={onChange} options={field.options ?? []} error={err} className="max-w-xs" />
    case 'productIds':
    case 'categoryIds':
    case 'projectIds': {
      const opts = field.kind === 'productIds' ? options.products : field.kind === 'categoryIds' ? options.categories : options.projects
      return <ItemPicker label={field.label} value={Array.isArray(value) ? (value as number[]) : []} onChange={onChange} options={opts} error={err} help={field.help} />
    }
    case 'items':
      return <ItemsEditor field={field} value={Array.isArray(value) ? (value as Record<string, unknown>[]) : []} onChange={onChange} errors={errors} path={path} options={options} />
  }
}

function ItemsEditor({
  field,
  value,
  onChange,
  errors,
  path,
  options,
}: {
  field: FieldDef
  value: Record<string, unknown>[]
  onChange: (v: Record<string, unknown>[]) => void
  errors: Record<string, string>
  path: string
  options: PickerOptions
}) {
  const id = useId()
  const max = field.maxItems ?? 20
  const subFields = field.fields ?? []
  // Stable keys for React without storing them in the saved content.
  const [keys, setKeys] = useState<string[]>(() => value.map(() => newKey('item')))
  const itemKeys = keys.length === value.length ? keys : value.map((_, i) => keys[i] ?? newKey('item'))
  const commit = (next: Record<string, unknown>[], nextKeys: string[]) => {
    setKeys(nextKeys)
    onChange(next)
  }
  return (
    <fieldset aria-labelledby={`${id}-legend`}>
      <div className="mb-2 flex items-center justify-between">
        <legend id={`${id}-legend`} className="adm-label">
          {field.label}
        </legend>
        <span className="font-mono text-[0.7rem] text-titanium-600">
          {value.length}/{max}
        </span>
      </div>
      {errors[path] ? <p className="adm-error mb-2">{errors[path]}</p> : null}
      <ol className="space-y-3">
        {value.map((item, i) => (
          <li key={itemKeys[i]} className="border border-titanium-200 bg-titanium-50/70 p-3">
            <div className="mb-2 flex items-center gap-1">
              <span className="mr-2 font-mono text-[0.7rem] uppercase tracking-[0.1em] text-titanium-600">
                {field.label} {i + 1}
              </span>
              <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={i === 0} onClick={() => commit(move(value, i, -1), move(itemKeys, i, -1))}>
                <MoveUpIcon size={16} />
                <span className="sr-only">
                  Move {field.label} {i + 1} up
                </span>
              </button>
              <button type="button" className="adm-btn adm-btn-ghost adm-btn-icon" disabled={i === value.length - 1} onClick={() => commit(move(value, i, 1), move(itemKeys, i, 1))}>
                <MoveDownIcon size={16} />
                <span className="sr-only">
                  Move {field.label} {i + 1} down
                </span>
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-ghost adm-btn-sm ml-auto text-signal-red"
                onClick={() =>
                  commit(
                    value.filter((_, j) => j !== i),
                    itemKeys.filter((_, j) => j !== i),
                  )
                }
              >
                <TrashIcon size={15} />
                Remove
                <span className="sr-only">
                  {' '}
                  {field.label} {i + 1}
                </span>
              </button>
            </div>
            <div className="space-y-4">
              <FieldsEditor
                fields={subFields}
                value={item}
                onChange={(next) =>
                  commit(
                    value.map((v, j) => (j === i ? next : v)),
                    itemKeys,
                  )
                }
                errors={errors}
                prefix={`${path}.${i}`}
                options={options}
              />
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="adm-btn adm-btn-secondary adm-btn-sm mt-3" disabled={value.length >= max} onClick={() => commit([...value, emptyItem(subFields)], [...itemKeys, newKey('item')])}>
        <PlusIcon size={16} />
        Add {field.label.toLowerCase().replace(/s$/, '')}
      </button>
    </fieldset>
  )
}
