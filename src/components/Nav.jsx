import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { lockScroll } from '../lib/scroll'
import { useAuth, useContent } from '../lib/store'
import { byRoute } from '../lib/route'

const links = [
  { id: 'destinations', label: 'Destinations' },
  { id: 'journeys', label: 'Journeys' },
  { id: 'atlas', label: 'Atlas' },
  { id: 'experiences', label: 'Experiences' },
  { id: 'voices', label: 'Stories' },
]
const ease = [0.76, 0, 0.24, 1]

export default function Nav({ goTo }) {
  const { journeys, site } = useContent()
  const { brand } = site
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    let last = window.scrollY
    // Hide on scroll down, reveal on scroll up; ignore tiny movements.
    const handler = () => {
      const y = window.scrollY
      setScrolled(y > 40)
      if (y > 400 && y > last + 4) setHidden(true)
      else if (y < last - 4 || y < 400) setHidden(false)
      last = y
    }
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [])

  useEffect(() => {
    lockScroll(open)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const go = (id) => {
    setOpen(false)
    setTimeout(() => goTo(id), open ? 450 : 0)
  }

  return (
    <>
      <motion.header
        animate={{ y: hidden && !open ? -110 : 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-x-3 top-3 z-50 md:inset-x-6 md:top-5"
      >
        <nav
          aria-label="Primary"
          className={`flex items-center justify-between rounded-full px-4 py-2.5 transition-colors duration-500 md:px-6 ${
            scrolled && !open ? 'bg-deep/80 shadow-lg shadow-deep/10 backdrop-blur-md' : 'bg-transparent'
          }`}
        >
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault()
              go('top')
            }}
            className="flex items-center gap-2 text-sand"
            aria-label="DOKO Tours and Travels, home"
          >
            <Logo />
            <span className="text-sm font-bold tracking-[0.3em]">DOKO</span>
            <span className="hidden text-[0.65rem] tracking-[0.2em] text-sand/70 sm:inline">TOURS &amp; TRAVELS</span>
          </a>

          <ul className="hidden items-center gap-7 lg:flex">
            {links.map((l) => (
              <li key={l.id}>
                <a
                  href={`#${l.id}`}
                  onClick={(e) => {
                    e.preventDefault()
                    go(l.id)
                  }}
                  className="link-underline py-1 text-sm text-sand/90 transition-colors hover:text-sand"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <a
              href={user ? '#/account' : '#/login'}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center gap-2 rounded-full px-3 text-sm text-sand/90 transition-colors hover:bg-sand/10 hover:text-sand"
            >
              {user ? (
                <>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sand text-xs font-bold text-deep" aria-hidden="true">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden md:inline">My trips</span>
                  <span className="sr-only md:hidden">My trips</span>
                </>
              ) : (
                <>
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
                  <span className="hidden md:inline">Sign in</span>
                  <span className="sr-only md:hidden">Sign in</span>
                </>
              )}
            </a>
            <button
              onClick={() => go('planner')}
              className="hidden min-h-11 rounded-full bg-sun px-5 text-sm font-semibold text-deep transition-colors duration-200 hover:bg-sand sm:block"
            >
              Plan a trip
            </button>
            <button
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-sand/30 text-sand transition-colors hover:bg-sand/10"
            >
              <span className={`absolute h-px w-5 bg-current transition-transform duration-300 ${open ? 'rotate-45' : '-translate-y-1'}`} />
              <span className={`absolute h-px w-5 bg-current transition-transform duration-300 ${open ? '-rotate-45' : 'translate-y-1'}`} />
            </button>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            initial={{ clipPath: 'circle(0% at calc(100% - 3rem) 2.6rem)' }}
            animate={{ clipPath: 'circle(150% at calc(100% - 3rem) 2.6rem)' }}
            exit={{ clipPath: 'circle(0% at calc(100% - 3rem) 2.6rem)' }}
            transition={{ duration: 0.8, ease }}
            data-lenis-prevent
            className="grain fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-deep text-sand"
          >
            {/* Keeps scrolled menu text from running under the logo and close button. */}
            <div aria-hidden="true" className="pointer-events-none sticky top-0 z-10 -mb-24 h-24 bg-gradient-to-b from-deep via-deep/95 to-deep/0" />
            <div className="mx-auto grid min-h-full max-w-7xl gap-12 px-6 pb-12 pt-28 md:grid-cols-[1.4fr_1fr] md:px-10">
              <ul className="flex flex-col gap-1">
                {[...links, { id: 'planner', label: 'Plan a trip' }].map((l, i) => (
                  <motion.li
                    key={l.id}
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 + i * 0.06, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <a
                      href={`#${l.id}`}
                      onClick={(e) => {
                        e.preventDefault()
                        go(l.id)
                      }}
                      className="group flex items-baseline gap-4"
                    >
                      <span className="eyebrow w-8 text-sea">0{i + 1}</span>
                      <span className="display text-5xl transition-colors duration-300 group-hover:italic group-hover:text-sun md:text-7xl">
                        {l.label}
                      </span>
                    </a>
                  </motion.li>
                ))}
              </ul>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="flex flex-col justify-end gap-6"
              >
                <p className="eyebrow text-sea">Journeys</p>
                <ul className="space-y-3">
                  {byRoute(journeys).map((j) => (
                    <li key={j.slug}>
                      <a
                        href={`#/journey/${j.slug}`}
                        onClick={() => setOpen(false)}
                        className="link-underline text-lg text-sand/85 hover:text-sand"
                      >
                        {j.title} <span className="text-sand/60">· {j.region}</span>
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-sand/60">{[brand.email, brand.phone].filter(Boolean).join(' · ')}</p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

export function Logo({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path d="M12 44 L27 22 L35 33 L41 26 L52 44 Z" fill="#F2795B" />
      <circle cx="45" cy="18" r="3.5" fill="currentColor" />
    </svg>
  )
}
