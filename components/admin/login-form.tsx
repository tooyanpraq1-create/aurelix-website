'use client'

import { useActionState } from 'react'
import { login, type LoginState } from '@/lib/actions/admin/auth'

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {})
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.error ? (
        <p role="alert" className="border-l-4 border-signal-red bg-[#fdf0ef] px-4 py-3 text-sm font-medium text-signal-red">
          {state.error}
        </p>
      ) : null}
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="text-sm font-medium text-graphite-900">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email}
          className="mt-2 block min-h-12 w-full border border-titanium-300 bg-white px-4 text-base focus:border-blue-600"
        />
      </div>
      <div>
        <label htmlFor="password" className="text-sm font-medium text-graphite-900">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="mt-2 block min-h-12 w-full border border-titanium-300 bg-white px-4 text-base focus:border-blue-600"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="flex min-h-12 w-full items-center justify-center bg-blue-600 px-6 font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
