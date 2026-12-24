import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { img, srcSet } from '../lib/media'
import { useContent } from '../lib/store'
import { showDate } from '../lib/estimate'
import { tourPath } from '../lib/routes'
import { HeartButton } from './Account'

const ease = [0.16, 1, 0.3, 1]

// Departures are set by the admin; the server already drops past dates.
const seatText = (d, w) => {
  if (d.status === 'soldout') return w.soldOut
  if (d.status === 'limited') return d.seats ? `Only ${d.seats} place${d.seats === 1 ? '' : 's'} left` : w.fewLeft
  return d.seats ? `${d.seats} ${d.seats === 1 ? 'place' : 'places'} available` : w.available
}

export default function TourDetail({ journey: j, onPlan, onOpen }) {
  const root = useRef(null)
  const { journeys, site } = useContent()
  const { brand, booking } = site
  const { tourPage: w, buttons, menu, tours } = site.words
  const [openDay, setOpenDay] = useState(0)
  const deps = useMemo(() => j.departures || [], [j])
  const [dep, setDep] = useState(() => deps.find((d) => d.status !== 'soldout')?.date ?? null)
  const chosen = deps.find((d) => d.date === dep && d.status !== 'soldout')
  const photos = j.gallery.filter(Boolean)
  const [heroLoaded, setHeroLoaded] = useState(false)
  const here = journeys.findIndex((x) => x.slug === j.slug)
  const next = journeys[(here + 1) % journeys.length]
  const previous = journeys[(here - 1 + journeys.length) % journeys.length]

  useGSAP(
    () => {
      ScrollTrigger.refresh()
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.to('[data-hero-img]', { yPercent: 18, scale: 1.1, ease: 'none', scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom top', scrub: true } })
        gsap.to('[data-hero-copy]', { yPercent: -40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom 20%', scrub: true } })
        gsap.utils.toArray('[data-rise]').forEach((el) =>
          gsap.from(el, { y: 50, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } }),
        )
        gsap.fromTo('[data-next-img]', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '[data-next]', start: 'top bottom', end: 'bottom bottom', scrub: true } })
      })
    },
    { scope: root, dependencies: [j.slug] },
  )

  return (
    <main ref={root} id="main" tabIndex={-1} className="outline-none">
      {/* Hero */}
      <section data-hero className="grain relative min-h-[max(100svh,560px)] overflow-hidden bg-deep text-sand" aria-labelledby="tour-title">
        <img
          data-hero-img
          src={img(j.image, 1920)}
          srcSet={srcSet(j.image)}
          sizes="100vw"
          alt={j.alt}
          onLoad={() => setHeroLoaded(true)}
          ref={(el) => el?.complete && !heroLoaded && setHeroLoaded(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${heroLoaded ? 'opacity-100' : 'opacity-0'}`}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-deep/50 via-deep/25 to-deep/90" />
        <div data-hero-copy className="relative z-10 mx-auto flex min-h-[inherit] max-w-[1600px] flex-col justify-end px-5 pb-10 pt-24 md:px-10 md:pb-16 md:pt-32">
          <motion.a
            href="/tours"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9 }}
            className="eyebrow mb-8 inline-flex w-fit items-center gap-2 text-sand/85 hover:text-brass"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6" /></svg>
            {menu.allTours}
          </motion.a>
          <div className="flex items-center gap-4">
            <p className="eyebrow text-sand">{j.region} · {j.place}</p>
            <HeartButton slug={j.slug} light />
          </div>
          <h1 id="tour-title" className="display mt-4 max-w-6xl text-[14vw] leading-[0.88] md:text-[8.5vw]">
            {j.title.split(' ').map((w, i) => (
              <span key={i} className="inline-block overflow-hidden pb-[0.05em] align-bottom">
                <motion.span
                  className="inline-block pr-[0.2em]"
                  initial={{ y: '110%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 1.1, ease, delay: 0.75 + i * 0.07 }}
                >
                  {w}
                </motion.span>
              </span>
            ))}
          </h1>
          <div className="mt-8 flex flex-col gap-6 lg:mt-10 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <motion.dl
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2, duration: 0.8, ease }}
            className="grid max-w-3xl flex-1 grid-cols-2 gap-x-6 gap-y-4 border-t border-sand/25 pt-5 sm:grid-cols-4 lg:pt-6"
          >
            {[
              [w.duration, `${j.days} ${tours.days}`],
              [w.level, j.level],
              [w.group, j.group],
              [w.from, `$${j.price.toLocaleString()}`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="eyebrow text-sand/70">{k}</dt>
                <dd className="mt-1 text-lg font-semibold">{v}</dd>
              </div>
            ))}
          </motion.dl>
          {journeys.length > 1 && (
            <motion.nav
              aria-label={w.browse}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.35, duration: 0.8 }}
              className="flex items-center justify-end gap-3"
            >
              <a href={tourPath(next.slug)} aria-hidden="true" tabIndex={-1} className="mr-2 text-right transition-colors hover:text-brass">
                <span className="block text-sm text-sand/75">{w.nextPlace}</span>
                <span className="display block text-2xl leading-tight">{next.place}</span>
              </a>
              {[[previous, w.previousPlace, 'M19 12H5M11 18l-6-6 6-6'], [next, w.nextPlace, 'M5 12h14M13 6l6 6-6 6']].map(([x, label, d]) => (
                <a key={label} href={tourPath(x.slug)} aria-label={`${label}: ${x.place}`} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-sand/50 transition-colors duration-300 hover:bg-sand hover:text-deep">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={d} /></svg>
                </a>
              ))}
            </motion.nav>
          )}
          </div>
        </div>
      </section>

      {/* Overview */}
      <section className="bg-sand px-5 py-24 md:px-10 md:py-36" aria-labelledby="overview-title">
        <div className="mx-auto grid max-w-[1600px] gap-12 md:grid-cols-12">
          <div className="md:col-span-3">
            <p className="eyebrow text-teal">{w.journey}</p>
            <h2 id="overview-title" className="sr-only">Overview</h2>
          </div>
          <div className="md:col-span-8">
            <p data-rise className="display text-4xl leading-[1.1] text-ink md:text-6xl">{j.summary}</p>
            <div className="mt-16 grid grid-cols-12 gap-4">
              <img data-rise src={img(photos[0], 1000, 1250)} alt={j.alt} loading="lazy" className={`w-full rounded-sm object-cover ${photos[1] ? 'col-span-7 aspect-[4/5]' : 'col-span-12 aspect-[3/2]'}`} />
              <div className={`flex flex-col justify-end gap-4 ${photos[1] ? 'col-span-5' : 'col-span-12'}`}>
                {photos[1] && <img data-rise src={img(photos[1], 700, 700)} alt="" loading="lazy" className="aspect-square w-full rounded-sm object-cover" />}
                {j.credit && <p className="text-sm text-muted">Photograph by {j.credit}.</p>}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Itinerary accordion */}
      <section className="bg-shell px-5 py-24 md:px-10 md:py-32" aria-labelledby="days-title">
        <div className="mx-auto grid max-w-[1600px] gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow text-teal">{w.dayByDay}</p>
            <h2 id="days-title" className="display mt-4 text-5xl text-ink md:text-7xl">{w.itinerary}</h2>
            <p className="mt-6 max-w-sm text-muted">
              {w.note}
            </p>
          </div>
          <ol className="border-t border-ink/15 lg:col-span-8">
            {j.itinerary.map((d, i) => {
              const open = openDay === i
              return (
                <li key={d.day} className="border-b border-ink/15">
                  <h3>
                    <button
                      onClick={() => setOpenDay(open ? -1 : i)}
                      aria-expanded={open}
                      aria-controls={`day-${i}`}
                      className="group grid w-full grid-cols-[4.5rem_1fr_auto] sm:grid-cols-[5.5rem_1fr_auto] items-center gap-4 py-7 text-left md:grid-cols-[8rem_1fr_auto]"
                    >
                      <span className="eyebrow text-teal">{w.day} {d.day}</span>
                      <span className={`display min-w-0 text-3xl [overflow-wrap:anywhere] transition-colors md:text-4xl ${open ? 'italic text-ocean' : 'text-ink group-hover:text-teal'}`}>{d.title}</span>
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/20 transition-transform duration-300 ${open ? 'rotate-45 bg-ocean text-sand' : ''}`} aria-hidden="true">
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                      </span>
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        id={`day-${i}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.5, ease }}
                        className="overflow-hidden"
                      >
                        <div className="grid gap-6 pb-8 md:grid-cols-[8rem_1fr_16rem]">
                          <span className="hidden md:block" />
                          <p className="max-w-lg text-muted">{d.text}</p>
                          <img src={img(d.image, 600, 400)} alt="" loading="lazy" className="aspect-[3/2] w-full rounded-sm object-cover" />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      {/* Inclusions + departures */}
      <section className="bg-deep px-5 py-24 text-sand md:px-10 md:py-32" aria-labelledby="book-title">
        <div className="mx-auto grid max-w-[1600px] gap-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow text-brass">{w.included}</p>
            <ul className="mt-8 space-y-4">
              {j.includes.map((x) => (
                <li key={x} className="flex items-start gap-4 border-b border-sand/15 pb-4">
                  <svg className="mt-1 h-4 w-4 shrink-0 text-brass" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M4 12l5 5L20 6" /></svg>
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <h2 id="book-title" className="display text-5xl md:text-7xl">{w.departures}</h2>
            {deps.length === 0 ? (
              <p className="mt-8 max-w-md border-l-2 border-brass pl-5 text-sand/85">{booking.noDates}</p>
            ) : (
              <fieldset className="mt-8">
                <legend className="sr-only">Departure dates</legend>
                <div className="space-y-3">
                  {deps.map((d, i) => {
                    const sold = d.status === 'soldout'
                    return (
                      <label
                        key={d.date + i}
                        className={`flex min-h-16 items-center justify-between gap-4 rounded-sm border px-5 py-4 transition-colors duration-200 ${
                          sold ? 'cursor-not-allowed border-sand/10 opacity-55' : dep === d.date ? 'cursor-pointer border-brass bg-sand/5' : 'cursor-pointer border-sand/20 hover:border-sand/50'
                        }`}
                      >
                        <span className="flex items-center gap-4">
                          <input type="radio" name="departure" checked={!sold && dep === d.date} disabled={sold} onChange={() => setDep(d.date)} className="h-4 w-4 accent-[#c9a96e]" />
                          <span>
                            <span className={`block font-semibold ${sold ? 'line-through' : ''}`}>{showDate(d.date)}</span>
                            <span className={`block text-sm ${d.status === 'limited' ? 'text-sun' : 'text-sand/70'}`}>{seatText(d, w)}</span>
                          </span>
                        </span>
                        <span className="text-lg font-semibold">${Number(d.price ?? j.price).toLocaleString()}</span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={() => onPlan(j.slug, chosen?.date)}
                className="group flex min-h-12 items-center gap-3 bg-sand px-7 font-medium text-deep transition-colors duration-200 hover:bg-brass"
              >
                {buttons.planJourney}
                <svg className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
              <a href={brand.email ? `mailto:${brand.email}?subject=${encodeURIComponent(j.title)}` : '/contact'} className="flex min-h-12 items-center border border-sand/40 px-7 font-medium transition-colors hover:bg-sand hover:text-deep">
                {buttons.talk}
              </a>
            </div>
            {booking.depositNote && <p className="mt-4 text-sm text-sand/70">{booking.depositNote}</p>}
          </div>
        </div>
      </section>

      {/* Next journey: a seamless lead-in to the next chapter */}
      <a
        data-next
        href={`/tours/${next.slug}`}
        onClick={(e) => {
          e.preventDefault()
          onOpen(next.slug)
        }}
        className="group relative block h-[80vh] overflow-hidden bg-deep text-sand"
        aria-label={`${w.next}: ${next.place}, ${next.title}`}
      >
        <img data-next-img src={img(next.image, 1920)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-70 transition-opacity duration-700 group-hover:opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-t from-deep/90 to-deep/20" />
        <div className="relative flex h-full flex-col items-center justify-center px-5 text-center">
          <p className="eyebrow text-brass">{w.next}</p>
          <p className="display mt-4 text-[16vw] leading-none transition-colors duration-500 group-hover:text-brass md:text-[10vw]">{next.place}</p>
          <p className="mt-4 text-sand/85">{next.title} · {next.days} {tours.days}</p>
        </div>
      </a>
    </main>
  )
}
