'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { changeOwnPasswordAction, createUserAction, resetUserPasswordAction, updateUserAction } from '@/lib/actions/admin/users'
import { ActionMessage, useActionRunner } from '../editor-kit'
import { Checkbox, SelectInput, TextInput } from '../fields'

const ROLE_OPTIONS = [
  { value: 'editor', label: 'Editor — manages website content, media, navigation and inquiries' },
  { value: 'admin', label: 'Administrator — everything, including users and site settings' },
]

/** Random, readable password (no ambiguous characters), generated in the browser with crypto.getRandomValues. */
function generatePassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const bytes = new Uint32Array(20)
  crypto.getRandomValues(bytes)
  let out = ''
  for (let i = 0; i < bytes.length; i++) {
    out += alphabet[bytes[i]! % alphabet.length]
    if (i % 5 === 4 && i < bytes.length - 1) out += '-'
  }
  return out
}

function PasswordWithGenerator({ value, onChange, error, label = 'Password' }: { value: string; onChange: (v: string) => void; error?: string; label?: string }) {
  const [show, setShow] = useState(false)
  return (
    <div>
      <TextInput label={label} type={show ? 'text' : 'password'} value={value} onChange={onChange} error={error} required mono autoComplete="new-password" help="At least 12 characters. Long passphrases are best." />
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          className="adm-btn adm-btn-secondary adm-btn-sm"
          onClick={() => {
            onChange(generatePassword())
            setShow(true)
          }}
        >
          Generate a strong password
        </button>
        <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setShow(!show)} aria-pressed={show}>
          {show ? 'Hide' : 'Show'} password
        </button>
      </div>
    </div>
  )
}

export function CreateUserForm() {
  const router = useRouter()
  const [v, setV] = useState({ name: '', email: '', role: 'editor', password: '' })
  const { pending, result, run, errors } = useActionRunner()
  return (
    <form
      className="adm-card max-w-2xl space-y-5 p-6"
      onSubmit={(e) => {
        e.preventDefault()
        run(() => createUserAction(v), { onSuccess: (r) => router.replace(`/admin/users/${r.data?.id}?created=1`), refresh: false })
      }}
    >
      <TextInput label="Full name" value={v.name} onChange={(x) => setV({ ...v, name: x })} error={errors.name} required max={100} autoComplete="off" />
      <TextInput label="Email address" type="email" value={v.email} onChange={(x) => setV({ ...v, email: x })} error={errors.email} required max={200} autoComplete="off" help="Used to sign in." />
      <SelectInput label="Role" value={v.role} onChange={(x) => setV({ ...v, role: x })} options={ROLE_OPTIONS} error={errors.role} />
      <PasswordWithGenerator value={v.password} onChange={(x) => setV({ ...v, password: x })} error={errors.password} label="Initial password" />
      <div className="flex flex-wrap items-center gap-3 border-t border-titanium-200 pt-5">
        <button type="submit" className="adm-btn adm-btn-primary" disabled={pending}>
          {pending ? 'Creating…' : 'Create account'}
        </button>
        <ActionMessage result={result} />
      </div>
    </form>
  )
}

export function EditUserForm({ id, initial, isSelf }: { id: number; initial: { name: string; role: 'admin' | 'editor'; isActive: boolean }; isSelf: boolean }) {
  const [v, setV] = useState(initial)
  const { pending, result, run, errors } = useActionRunner()
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        run(() => updateUserAction(id, v))
      }}
    >
      <TextInput label="Full name" value={v.name} onChange={(x) => setV({ ...v, name: x })} error={errors.name} required max={100} />
      <SelectInput label="Role" value={v.role} onChange={(x) => setV({ ...v, role: x === 'admin' ? 'admin' : 'editor' })} options={ROLE_OPTIONS} disabled={isSelf} help={isSelf ? 'You cannot change your own role.' : 'Changing the role signs the user out so the new permissions apply immediately.'} />
      <Checkbox label="Account is active" checked={v.isActive} onChange={(x) => setV({ ...v, isActive: x })} disabled={isSelf} help={isSelf ? 'You cannot deactivate your own account.' : 'Inactive accounts cannot sign in. Their history is kept.'} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="adm-btn adm-btn-dark" disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </button>
        <ActionMessage result={result} />
      </div>
    </form>
  )
}

export function ResetPasswordForm({ id }: { id: number }) {
  const [password, setPassword] = useState('')
  const { pending, result, run, errors } = useActionRunner()
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        run(() => resetUserPasswordAction(id, password), { onSuccess: () => setPassword('') })
      }}
    >
      <PasswordWithGenerator value={password} onChange={setPassword} error={errors.password} label="New password" />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="adm-btn adm-btn-secondary" disabled={pending || !password}>
          {pending ? 'Saving…' : 'Set new password'}
        </button>
        <ActionMessage result={result} />
      </div>
    </form>
  )
}

export function ChangeOwnPasswordForm() {
  const [v, setV] = useState({ current: '', password: '', confirm: '' })
  const { pending, result, run, errors } = useActionRunner()
  return (
    <form
      className="max-w-lg space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        run(() => changeOwnPasswordAction(v), { onSuccess: () => setV({ current: '', password: '', confirm: '' }) })
      }}
    >
      <TextInput label="Current password" type="password" value={v.current} onChange={(x) => setV({ ...v, current: x })} error={errors.current} required autoComplete="current-password" />
      <TextInput label="New password" type="password" value={v.password} onChange={(x) => setV({ ...v, password: x })} error={errors.password} required autoComplete="new-password" help="At least 12 characters. A passphrase of several words works well." />
      <TextInput label="Repeat the new password" type="password" value={v.confirm} onChange={(x) => setV({ ...v, confirm: x })} error={errors.confirm} required autoComplete="new-password" />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="adm-btn adm-btn-dark" disabled={pending}>
          {pending ? 'Saving…' : 'Change password'}
        </button>
        <ActionMessage result={result} />
      </div>
    </form>
  )
}
