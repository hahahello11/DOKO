// Settings that must be right before the site goes live.
export const PROD = process.argv.includes('--prod')

/** The site's public address, from SITE_URL only. Never taken from a request, which a stranger controls. */
export function siteOrigin() {
  const raw = process.env.SITE_URL
  if (!raw) return PROD ? null : 'http://localhost:5173'
  try {
    const u = new URL(raw)
    return ['http:', 'https:'].includes(u.protocol) ? u.origin : null
  } catch {
    return null
  }
}

/** Stops the live server with a plain explanation when a needed setting is missing. */
export function checkConfig() {
  if (siteOrigin()) return
  console.error('SITE_URL is missing or not a web address. Add it to .env, for example:\n  SITE_URL=https://www.your-domain.com\nTo try the live build on this computer, use SITE_URL=http://localhost:8787')
  process.exit(1)
}

/**
 * How many proxies stand between visitors and this server (TRUST_PROXY).
 * 0 = reached directly. Hosting services usually need 1. Too high lets visitors fake their
 * address; too low makes every visitor share one address, and so one set of limits.
 */
export const trustProxy = () => Math.max(0, Number.parseInt(process.env.TRUST_PROXY || '0', 10) || 0)
