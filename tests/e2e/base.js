import { expect, test as base } from '@playwright/test'
import { ADMIN } from './admin-account.js'

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
let n = 0

/** One browser holds one session: this replaces a visitor's sign-in. */
export async function signInAdmin(page) {
  const ip = `10.${process.pid & 255}.${n >> 8}.${n++ & 255}` // sign-ins are limited per address
  const r = await page.request.post('/api/auth/admin/login', { data: ADMIN, headers: { 'X-Forwarded-For': ip } })
  expect(r.ok()).toBe(true)
  return async (path, method = 'GET', data) => {
    const x = await page.request.fetch(`/api/admin${path}`, { method, data })
    expect(x.ok(), await x.text()).toBe(true)
    return x.json()
  }
}

/** Pages skip the loading screen, load no outside photos or films, and fail on any script error. */
export const test = base.extend({
  skipIntro: [true, { option: true }],
  page: async ({ page, skipIntro }, use) => {
    const problems = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && problems.push(m.text()))
    await page.route(/images\.unsplash\.com|videos\.pexels\.com/, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ contentType: 'image/png', body: PIXEL }) : r.abort()))
    if (skipIntro) await page.addInitScript(() => {
      // Firefox also runs this on the empty first page, which has no storage.
      if (location.protocol.startsWith('http')) sessionStorage.setItem('doko-loading-screen-seen', '1')
    })
    await use(page)
    expect(problems).toEqual([])
  },
  /** Signs this browser in as the admin and returns a helper for /api/admin calls. */
  admin: async ({ page }, use) => use(await signInAdmin(page)),
})
export { expect }

export const PAGES = ['/', '/tours', '/tours/khumbu', '/services', '/visa', '/about', '/contact', '/faq', '/terms', '/privacy', '/login', '/signup', '/forgot', '/reset', '/no-such-page']
export const settle = (page) => page.waitForFunction(() => {
  const m = document.querySelector('main h1')
  return m && document.fonts.status === 'loaded'
})
