// Moving between pages without a reload. Components use plain <a href="/tours"> links;
// App catches the clicks (see onLinkClick) and everything else calls navigate().
import { useSyncExternalStore } from 'react'
import { legacyPath } from './routes'

const listeners = new Set()
const tell = () => listeners.forEach((l) => l())

// Links shared before the site had real addresses ("/#/journey/khumbu") still open.
function upgradeOldLink() {
  const now = legacyPath(window.location.hash)
  if (now) window.history.replaceState(null, '', now)
}

// The admin can hold a move back while there are unsaved edits. Returns false to stay.
let blocker = null
export const setBlocker = (fn) => {
  blocker = fn
}
let here = typeof window === 'undefined' ? '' : window.location.href

if (typeof window !== 'undefined') {
  upgradeOldLink()
  here = window.location.href
  window.addEventListener('popstate', () => {
    if (blocker && !blocker()) {
      window.history.pushState(null, '', here) // stay on the page being edited
      return
    }
    upgradeOldLink()
    here = window.location.href
    tell()
  })
}

export function navigate(to, { replace = false } = {}) {
  const url = new URL(to, window.location.href)
  if (url.href === window.location.href) return
  if (blocker && !blocker()) return
  window.history[replace ? 'replaceState' : 'pushState'](null, '', url)
  here = window.location.href
  tell()
}

const subscribe = (l) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
/** The current address as "/path?query". */
export const useAddress = () => useSyncExternalStore(subscribe, () => window.location.pathname + window.location.search)

/** One listener for the whole page. Leaves new tabs, downloads, other sites and files to the browser. */
export function onLinkClick(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const a = e.target.closest?.('a[href]')
  if (!a || a.target || a.hasAttribute('download') || a.origin !== window.location.origin || /^\/(api|uploads)\//.test(a.pathname)) return
  e.preventDefault()
  navigate(a.href)
}
