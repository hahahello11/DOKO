// Site-wide state: editable content (from the API) and the signed-in visitor/admin.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { api } from './api'
import { mergeSite } from '../data/site'
import { chapterNumbers } from './chapters'

const ContentCtx = createContext(null)
const OfflineCtx = createContext(null)
const AuthCtx = createContext(null)
const REFRESH_MS = 2 * 60 * 1000

const initialsOf = (name) =>
  name
    .replace(/^the\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

// Shape API content the way components expect (numbers, initials, a featured journey).
function normalise({ journeys, upcoming = [], experiences, testimonials, site, redirects = {} }) {
  const featured = journeys.find((j) => j.featured) || journeys[0]
  const merged = mergeSite(site)
  return {
    site: merged,
    chapters: chapterNumbers({ site: merged, upcoming, experiences, testimonials }),
    redirects,
    journeys,
    upcoming,
    // The home page shows a selection; the Tours page shows everything.
    homeJourneys: journeys.filter((j) => j.onHome !== false || j === featured),
    featured,
    experiences: experiences.map((e, i) => ({ ...e, n: String(i + 1).padStart(2, '0') })),
    testimonials: testimonials.map((t) => ({ ...t, initials: initialsOf(t.name) })),
  }
}

const rawOf = (d) => JSON.stringify([d.journeys, d.upcoming, d.experiences, d.testimonials, d.site, d.redirects])

/** The live server puts the content inside the page, so the first draw needs no extra request. */
function embedded() {
  try {
    const data = JSON.parse(document.getElementById('content')?.textContent || 'null')
    return data?.journeys?.length ? data : null
  } catch {
    return null
  }
}

export function ContentProvider({ children }) {
  const [first] = useState(embedded)
  const [content, setContent] = useState(() => (first ? normalise(first) : null))
  const [down, setDown] = useState(false)

  const lastRaw = useRef(first ? rawOf(first) : '')
  const retry = useRef({ timer: null, wait: 3000 })

  const load = useCallback(async () => {
    try {
      const data = await api('/content')
      if (!data.journeys?.length) throw new Error('empty')
      retry.current.wait = 3000
      setDown(false)
      // Only re-render when something actually changed.
      const raw = rawOf(data)
      if (raw === lastRaw.current) return
      lastRaw.current = raw
      setContent(normalise(data))
    } catch {
      // Keep whatever is on screen. With nothing yet, App says so: old demo prices must never show.
      // Try again after 3s, 6s, 12s… up to a minute.
      setDown(true)
      clearTimeout(retry.current.timer)
      retry.current.timer = setTimeout(load, retry.current.wait)
      retry.current.wait = Math.min(60000, retry.current.wait * 2)
    }
  }, [])

  useEffect(() => {
    if (!first) load()
    // Pick up admin edits on pages that are already open:
    // every couple of minutes while visible, and whenever the visitor comes back to the tab.
    const every = setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, REFRESH_MS)
    let lastCheck = Date.now()
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || Date.now() - lastCheck < 15000) return
      lastCheck = Date.now()
      load()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    const pending = retry.current
    return () => {
      clearInterval(every)
      clearTimeout(pending.timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [load, first])

  const look = content?.site.brand.look
  useLayoutEffect(() => {
    if (look) document.documentElement.dataset.look = look
  }, [look])

  const value = useMemo(() => (content ? { ...content, reload: load } : null), [content, load])
  return (
    <ContentCtx.Provider value={value}>
      <OfflineCtx.Provider value={down ? load : null}>{children}</OfflineCtx.Provider>
    </ContentCtx.Provider>
  )
}

export const useContent = () => useContext(ContentCtx)
/** Null while the server answers; otherwise a function that tries again. */
export const useOffline = () => useContext(OfflineCtx)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [admin, setAdmin] = useState(false)
  const [checked, setChecked] = useState(false)
  const [favourites, setFavourites] = useState(() => new Set())

  const refresh = useCallback(async () => {
    try {
      const me = await api('/auth/me')
      setUser(me.user)
      setAdmin(me.admin)
      if (me.user) {
        const f = await api('/account/favourites')
        setFavourites(new Set(f.slugs))
      } else setFavourites(new Set())
    } catch {
      setUser(null)
    } finally {
      setChecked(true)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const signIn = useCallback(
    async (email, password) => {
      await api('/auth/login', { method: 'POST', body: { email, password } })
      await refresh()
    },
    [refresh],
  )
  const signUp = useCallback(
    async (name, email, password) => {
      await api('/auth/signup', { method: 'POST', body: { name, email, password } })
      await refresh()
    },
    [refresh],
  )
  const signOut = useCallback(async () => {
    await api('/auth/logout', { method: 'POST', body: {} }).catch(() => {})
    setUser(null)
    setAdmin(false)
    setFavourites(new Set())
  }, [])

  // Optimistic toggle; rolls back if the server refuses.
  const toggleFavourite = useCallback(
    async (slug) => {
      const had = favourites.has(slug)
      const next = new Set(favourites)
      had ? next.delete(slug) : next.add(slug)
      setFavourites(next)
      try {
        await api(`/account/favourites/${slug}`, { method: had ? 'DELETE' : 'PUT', body: {} })
      } catch {
        setFavourites(favourites)
      }
    },
    [favourites],
  )

  const value = useMemo(
    () => ({ user, admin, checked, favourites, refresh, signIn, signUp, signOut, toggleFavourite }),
    [user, admin, checked, favourites, refresh, signIn, signUp, signOut, toggleFavourite],
  )
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
