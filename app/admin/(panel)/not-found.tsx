import Link from 'next/link'

export default function AdminNotFound() {
  return (
    <div className="max-w-xl py-10">
      <p className="type-label text-titanium-600">404</p>
      <h1 className="type-wide mt-2 text-3xl font-semibold">This admin page does not exist</h1>
      <p className="mt-3 text-titanium-600">The item may have been deleted, or the address is mistyped.</p>
      <Link href="/admin" className="adm-btn adm-btn-dark mt-6">
        Back to the dashboard
      </Link>
    </div>
  )
}
