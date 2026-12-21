import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { api } from '../lib/api'
import { useAuth, useContent } from '../lib/store'
import { img } from '../data/content'

const statusStyle = {
  received: 'bg-sand-2 text-ink',
  'itinerary sent': 'bg-sea/30 text-ocean',
  booked: 'bg-ocean text-sand',
  closed: 'bg-ink/10 text-muted',
}
const statusText = {
  received: 'Received. A designer will reply within one working day.',
  'itinerary sent': 'Your first itinerary has been emailed to you.',
  booked: 'Booked. See you on the trail.',
  closed: 'Closed.',
}

export function HeartButton({ slug, className = '', light = false }) {
  const { user, favourites, toggleFavourite } = useAuth()
  const on = favourites.has(slug)
  const click = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user) {
      window.location.hash = `#/login?next=${encodeURIComponent(`#/journey/${slug}`)}`
      return
    }
    toggleFavourite(slug)
  }
  return (
    <button
      type="button"
      onClick={click}
      aria-pressed={on}
      aria-label={on ? 'Remove from saved journeys' : 'Save this journey'}
      title={user ? undefined : 'Sign in to save journeys'}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
        light
          ? `border-sand/50 ${on ? 'bg-sun text-deep border-sun' : 'text-sand hover:bg-sand/15'}`
          : `border-ink/20 ${on ? 'bg-ocean text-sand border-ocean' : 'text-ink hover:border-ocean'}`
      } ${className}`}
    >
      <motion.svg
        key={on ? 'on' : 'off'}
        initial={{ scale: 0.6 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 500, damping: 18 }}
        className="h-[18px] w-[18px]"
        viewBox="0 0 24 24"
        fill={on ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="M12 21s-7.5-4.6-9.5-9.3C1.2 8.4 3.3 5 6.8 5c2 0 3.6 1.1 5.2 3 1.6-1.9 3.2-3 5.2-3 3.5 0 5.6 3.4 4.3 6.7C19.5 16.4 12 21 12 21z" />
      </motion.svg>
    </button>
  )
}

export default function Account({ onOpen, goTo }) {
  const { user, checked, favourites, signOut } = useAuth()
  const { journeys } = useContent()
  const [requests, setRequests] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (checked && !user) window.location.hash = '#/login?next=%23%2Faccount'
  }, [checked, user])

  useEffect(() => {
    if (!user) return
    api('/account/requests')
      .then((r) => setRequests(r.requests))
      .catch((e) => setError(e.message))
  }, [user])

  if (!user) return <main id="main" className="min-h-screen bg-sand" />

  const saved = journeys.filter((j) => favourites.has(j.slug))
  const money = (n) => `$${Number(n).toLocaleString()}`
  const fmt = (s) => new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <main id="main" tabIndex={-1} className="bg-sand outline-none">
      <section className="grain relative overflow-hidden bg-deep px-5 pb-16 pt-36 text-sand md:px-10 md:pb-24 md:pt-44">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-sea">My trips</p>
            <h1 className="display mt-4 text-6xl md:text-8xl">
              Hello, <em className="text-sun">{user.name.split(' ')[0]}.</em>
            </h1>
            <p className="mt-4 text-sand/75">{user.email}</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => goTo('planner')} className="min-h-12 rounded-full bg-sun px-6 font-semibold text-deep transition-colors hover:bg-sand">
              Plan a new trip
            </button>
            <button
              onClick={async () => {
                await signOut()
                window.location.hash = '#/'
              }}
              className="min-h-12 rounded-full border border-sand/40 px-6 font-semibold transition-colors hover:bg-sand hover:text-deep"
            >
              Sign out
            </button>
          </div>
        </div>
      </section>

      <section aria-labelledby="saved-title" className="px-5 py-20 md:px-10 md:py-28">
        <div className="mx-auto max-w-[1600px]">
          <div className="flex items-baseline justify-between border-b border-ink/15 pb-6">
            <h2 id="saved-title" className="display text-4xl text-ink md:text-6xl">Saved journeys</h2>
            <span className="eyebrow text-muted">{saved.length} saved</span>
          </div>
          {saved.length === 0 ? (
            <p className="mt-10 max-w-md text-muted">
              Nothing saved yet. Tap the heart on any journey to keep it here.{' '}
              <button onClick={() => goTo('journeys')} className="link-underline font-semibold text-teal">Browse journeys</button>
            </p>
          ) : (
            <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {saved.map((j, i) => (
                  <motion.li key={j.slug} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className={`relative ${i % 3 === 1 ? 'lg:mt-16' : ''}`}>
                    <a
                      href={`#/journey/${j.slug}`}
                      onClick={(e) => {
                        e.preventDefault()
                        onOpen(j.slug)
                      }}
                      className="group block"
                    >
                      <div className="relative overflow-hidden rounded-sm">
                        <img src={img(j.image, 800, 1000)} alt={j.alt} loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      </div>
                      <p className="eyebrow mt-5 text-teal">{j.place}, {j.region}</p>
                      <h3 className="display mt-2 text-3xl text-ink transition-colors group-hover:text-teal md:text-4xl">{j.title}</h3>
                      <p className="mt-2 text-sm text-muted">{j.days} days · from {money(j.price)}</p>
                    </a>
                    <HeartButton slug={j.slug} light className="absolute right-4 top-4 bg-deep/30 backdrop-blur" />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="req-title" className="bg-shell px-5 py-20 md:px-10 md:py-28">
        <div className="mx-auto max-w-[1600px]">
          <div className="flex items-baseline justify-between border-b border-ink/15 pb-6">
            <h2 id="req-title" className="display text-4xl text-ink md:text-6xl">Trip requests</h2>
            <span className="eyebrow text-muted">{requests?.length ?? 0} sent</span>
          </div>
          {error && <p role="alert" className="mt-8 text-[#9b2c1c]">{error}</p>}
          {requests === null && !error && <p className="mt-8 text-muted">Loading your requests…</p>}
          {requests?.length === 0 && (
            <p className="mt-10 max-w-md text-muted">
              No requests yet. Requests you send while signed in appear here.{' '}
              <button onClick={() => goTo('planner')} className="link-underline font-semibold text-teal">Open the trip planner</button>
            </p>
          )}
          {requests?.length > 0 && (
            <ul>
              {requests.map((r) => (
                <li key={r.ref} className="grid gap-4 border-b border-ink/15 py-8 md:grid-cols-[1.4fr_1fr_1fr_auto] md:items-center">
                  <div>
                    <p className="eyebrow text-muted">{r.ref} · sent {fmt(r.createdAt)}</p>
                    <p className="display mt-2 text-3xl text-ink">{r.title}</p>
                    <p className="text-sm text-muted">{r.place}</p>
                  </div>
                  <p className="text-sm text-ink">
                    {r.month} · {r.days} days · {r.travellers} {r.travellers === 1 ? 'traveller' : 'travellers'}
                  </p>
                  <p className="text-sm text-ink">
                    Est. {money(r.perPerson)} pp
                    <span className="block text-muted">{money(r.total)} total</span>
                  </p>
                  <div className="md:text-right">
                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle[r.status] || statusStyle.received}`}>{r.status}</span>
                    <p className="mt-2 max-w-[16rem] text-xs text-muted md:ml-auto">{statusText[r.status]}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  )
}
