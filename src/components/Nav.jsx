import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { lockScroll } from '../lib/scroll'
import { useAuth, useContent } from '../lib/store'

// `id` is a chapter of the home page, `href` a page of its own. Names come from the admin.
const links = [
  { id: 'upcoming', word: 'upcoming', menuOnly: true },
  { id: 'destinations', word: 'destinations' },
  { href: '/tours', word: 'tours' },
  { id: 'atlas', word: 'atlas' },
  { id: 'experiences', word: 'experiences', menuOnly: true },
  { id: 'voices', word: 'stories' },
  { href: '/visa', word: 'visa' },
  { href: '/services', word: 'services' },
  { href: '/contact', word: 'contact' },
]
const ease = [0.76, 0, 0.24, 1]

export default function Nav({ goTo, solid = false }) {
  const { homeJourneys, site, chapters } = useContent()
  const { brand } = site
  const w = site.words.menu
  const toggle = useRef(null)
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
    if (!open) return
    // The page behind the open menu can't be reached by keyboard or screen reader.
    const page = document.getElementById('page')
    page.inert = true
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      page.inert = false
      window.removeEventListener('keydown', onKey)
    }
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
        className="fixed inset-x-0 top-0 z-50"
      >
        <nav
          aria-label="Primary"
          className={`flex items-center justify-between border-b px-5 transition-[background-color,border-color,padding] duration-700 md:px-10 ${
            (scrolled || solid) && !open ? 'border-sand/10 bg-deep/95 py-2.5' : 'border-transparent py-4 md:py-6'
          }`}
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault()
              go('top')
            }}
            className="flex items-center gap-2 text-sand"
            aria-label={`${brand.name}, home`}
          >
            <Logo />
            <BrandName name={brand.short} tagline={w.tagline} />
          </a>

          <ul className="hidden items-center gap-7 lg:flex">
            {links.filter((l) => !l.menuOnly).map((l) => (
              <li key={l.word}>
                <a
                  href={l.href || `/#${l.id}`}
                  onClick={(e) => {
                    if (l.href) return
                    e.preventDefault()
                    go(l.id)
                  }}
                  className="link-underline py-1 text-sm text-sand/90 transition-colors hover:text-sand"
                >
                  {w[l.word]}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <a
              href={user ? '/account' : '/login'}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center gap-2 rounded-full px-3 text-sm text-sand/90 transition-colors hover:bg-sand/10 hover:text-sand"
            >
              {user ? (
                <>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sand text-xs font-bold text-deep" aria-hidden="true">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden md:inline">{w.myTrips}</span>
                  <span className="sr-only md:hidden">{w.myTrips}</span>
                </>
              ) : (
                <>
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
                  <span className="hidden md:inline">{w.signIn}</span>
                  <span className="sr-only md:hidden">{w.signIn}</span>
                </>
              )}
            </a>
            <button
              onClick={() => go('planner')}
              className="mr-2 hidden min-h-11 border border-sand/45 px-6 text-sm text-sand transition-colors duration-300 hover:border-sand hover:bg-sand hover:text-deep sm:block"
            >
              {w.plan}
            </button>
            <button
              ref={toggle}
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
            role="group"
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
                {[...links.filter((l) => !['upcoming', 'experiences'].includes(l.id) || chapters[l.id]), { id: 'planner', word: 'plan' }].map((l, i) => (
                  <motion.li
                    key={l.word}
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 + i * 0.06, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <a
                      href={l.href || `/#${l.id}`}
                      onClick={(e) => {
                        if (l.href) return setOpen(false)
                        e.preventDefault()
                        go(l.id)
                      }}
                      className="group flex items-baseline gap-4"
                    >
                      <span className="eyebrow w-8 text-brass">0{i + 1}</span>
                      <span className="display text-5xl transition-colors duration-300 group-hover:text-brass md:text-7xl">
                        {w[l.word]}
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
                <p className="eyebrow text-brass">{w.journeys}</p>
                <ul className="space-y-3">
                  {homeJourneys.map((j) => (
                    <li key={j.slug}>
                      <a
                        href={`/tours/${j.slug}`}
                        onClick={() => setOpen(false)}
                        className="link-underline text-lg text-sand/85 hover:text-sand"
                      >
                        {j.title} <span className="text-sand/60">· {j.region}</span>
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="flex gap-6 text-lg text-sand/85">
                  <a href="/about" onClick={() => setOpen(false)} className="link-underline hover:text-sand">{w.about}</a>
                  <a href="/faq" onClick={() => setOpen(false)} className="link-underline hover:text-sand">{w.faq}</a>
                </p>
                <p className="text-sm text-sand/60">{[brand.email, brand.phone].filter(Boolean).join(' · ')}</p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

/** The name with its second line. Where room is short, on phones and small laptops, that line sits under the name. */
export function BrandName({ name, tagline }) {
  return (
    <span className="flex flex-col gap-1 leading-none sm:flex-row sm:items-center sm:gap-2 lg:flex-col lg:items-start lg:gap-1 xl:flex-row xl:items-center xl:gap-2">
      <span className="text-sm font-bold leading-none tracking-[0.3em]">{name}</span>
      <span className="whitespace-nowrap text-[0.65rem] leading-none tracking-[0.12em] text-sand/75 sm:tracking-[0.2em] lg:tracking-[0.12em] xl:tracking-[0.2em]">{tagline}</span>
    </span>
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
