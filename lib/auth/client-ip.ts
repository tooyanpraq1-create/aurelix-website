/**
 * Client address used for rate limiting and the audit trail.
 *
 * X-Forwarded-For can be written by anyone, so it is trusted only as far as the operator says:
 * TRUSTED_PROXY_HOPS is the number of reverse proxies in front of the app that append to the header
 * (nginx, a load balancer …). The address added by the outermost trusted proxy is used; everything to
 * its left may be forged. With 0 or 1 that is the rightmost value. Without any proxy, Next.js fills the
 * header from the socket only when the client did not send one itself, so production deployments should
 * run behind a proxy (see docs/03-installation.md).
 */
export function clientIpFrom(forwardedFor: string | null, realIp: string | null, hopsSetting = process.env.TRUSTED_PROXY_HOPS): string {
  const parts = (forwardedFor ?? '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
  const hops = Math.min(10, Math.max(0, Number.parseInt(hopsSetting ?? '0', 10) || 0))
  if (parts.length) return parts[Math.max(0, parts.length - Math.max(1, hops))]!.slice(0, 64)
  return (realIp ?? '').trim().slice(0, 64) || 'unknown'
}
