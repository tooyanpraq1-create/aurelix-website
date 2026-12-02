/**
 * Only same-site admin pages or draft previews are allowed as the post-login destination, so the
 * login form cannot be abused as an open redirect.
 */
export function safeNext(value: unknown) {
  const v = typeof value === 'string' ? value : ''
  if (v.startsWith('//') || v.includes('\\') || /[\u0000-\u001f]/.test(v)) return '/admin'
  if (/^\/(en|th)\/preview\/[a-z]+\/[A-Za-z0-9-]+$/.test(v)) return v
  if (!/^\/admin(\/[A-Za-z0-9\-/?=&]*)?$/.test(v) || v.startsWith('/admin/login')) return '/admin'
  return v
}
