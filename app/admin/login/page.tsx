import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/admin/login-form'
import { Logo } from '@/components/site/logo'
import { getSessionUser } from '@/lib/auth/session'

export const metadata: Metadata = { title: 'Sign in' }

export default async function LoginPage({ searchParams }: PageProps<'/admin/login'>) {
  if (await getSessionUser()) redirect('/admin')
  const sp = await searchParams
  const nextParam = typeof sp.next === 'string' ? sp.next : '/admin'
  const signedOut = sp.signedOut === '1'
  return (
    <main className="on-dark relative flex min-h-svh items-center justify-center bg-graphite-950 px-5 py-16">
      <div aria-hidden="true" className="bg-grid-dark absolute inset-0 opacity-70" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo companyName="AURELIX Industrial Systems" />
        </div>
        <div className="on-light bg-white p-8 shadow-2xl sm:p-10">
          <h1 className="type-wide text-2xl text-graphite-950">Sign in to the CMS</h1>
          <p className="mt-2 text-sm text-titanium-600">Website content management for authorised staff.</p>
          {signedOut ? (
            <p role="status" className="mt-6 border-l-4 border-signal-green bg-[#eef8f2] px-4 py-3 text-sm text-signal-green">
              You have been signed out.
            </p>
          ) : null}
          <div className="mt-8">
            <LoginForm next={nextParam} />
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-titanium-500">Accounts are created by an administrator. There is no self-registration.</p>
      </div>
    </main>
  )
}
