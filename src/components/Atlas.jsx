import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { img } from '../lib/media'
import { useNear } from '../lib/near'
import { useContent } from '../lib/store'
import { byRoute } from '../lib/route'
import { Heading, Lines } from './Rich'
import ChapterLine from './ChapterLine'
import Globe from './Globe'

// Card slides in from the side you're heading towards.
const slide = {
  enter: (d) => ({ opacity: 0, x: 24 * d }),
  center: { opacity: 1, x: 0 },
  leave: (d) => ({ opacity: 0, x: -24 * d }),
}

export default function Atlas({ onOpen }) {
  const root = useRef(null)
  const { journeys, featured, site } = useContent()
  const { tours, buttons } = site.words
  const sec = site.sections.atlas
  const [active, setActive] = useState(featured.slug)

  const current = journeys.find((j) => j.slug === active) || featured
  // Previous / next follow the gold route: west to east around the world.
  const order = useMemo(() => byRoute(journeys), [journeys])
  const idx = Math.max(0, order.findIndex((j) => j.slug === current.slug))
  const [dir, setDir] = useState(1)
  const pick = (slug) => {
    setDir(order.findIndex((j) => j.slug === slug) < idx ? -1 : 1)
    setActive(slug)
  }
  const step = (d) => {
    setDir(d)
    setActive(order[(idx + d + order.length) % order.length].slug)
  }
  const nextPlace = order[(idx + 1) % order.length]

  // Warm the photos on either side, so stepping through never shows an empty frame.
  const near = useNear(root)
  useEffect(() => {
    if (!near) return
    for (const d of [1, -1]) new Image().src = img(order[(idx + d + order.length) % order.length].image, 800, 520)
  }, [near, order, idx])

  return (
    <section ref={root} id="atlas" aria-labelledby="atlas-title" className="relative bg-shell px-5 pb-28 pt-10 md:px-10 md:pb-48 md:pt-14">
      <div className="mx-auto max-w-[1600px]">
        <ChapterLine of="atlas" title={sec.chapter} />
        <div className="grid gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <h2 id="atlas-title" className="display text-6xl text-ink md:text-8xl">
              <Heading h={sec} count={journeys.length} />
            </h2>
          </div>
          <p className="max-w-md text-muted md:col-span-4 md:col-start-9">
            <Lines
              text={sec.intro.replace('{route}', order.length > 1 ? `, from ${order[0].place} to ${order.at(-1).place}` : '')}
              count={journeys.length}
            />
          </p>
        </div>

        <div className="mt-14 grid gap-8 lg:grid-cols-12">
          <div data-map className="flex items-center justify-center lg:col-span-8">
            <div className="w-full max-w-[40rem]">
            <Globe places={order} active={current.slug} onPick={pick} onOpen={onOpen} label={`${site.brand.short}: ${sec.chapter}`} />
            </div>
          </div>

          {/* A steady height, so the globe beside it stays put as the text changes. */}
          <div className="lg:col-span-4 lg:min-h-[47rem]">
            {order.length > 1 && (
              <div
                className="flex items-center justify-between gap-4 border-t border-ink/15 py-4"
                role="group"
                aria-label="Browse places"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') step(-1)
                  if (e.key === 'ArrowRight') step(1)
                }}
              >
                <p className="eyebrow min-w-0 truncate text-muted">
                  <span className="tabular-nums text-ink">{String(idx + 1).padStart(2, '0')}</span> / <span className="tabular-nums">{String(order.length).padStart(2, '0')}</span>
                  <span className="hidden sm:inline"> · Next: {nextPlace.place}</span>
                </p>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label={`Previous place: ${order[(idx - 1 + order.length) % order.length].place}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/20 text-ink transition-colors duration-200 hover:border-ocean hover:bg-ocean hover:text-sand"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6" /></svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label={`Next place: ${nextPlace.place}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/20 text-ink transition-colors duration-200 hover:border-ocean hover:bg-ocean hover:text-sand"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </button>
                </div>
              </div>
            )}
            <div aria-live="polite">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.article
                key={current.slug}
                custom={dir}
                variants={slide}
                initial="enter"
                animate="center"
                exit="leave"
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="pt-2"
              >
                <div className="overflow-hidden rounded-sm">
                  <img loading="lazy" src={img(current.image, 800, 520)} alt={current.alt} className="aspect-[16/10] w-full object-cover" />
                </div>
                <p className="eyebrow mt-5 text-teal">
                  {current.region} · {current.coords[1].toFixed(1)}°, {current.coords[0].toFixed(1)}°
                </p>
                <h3 className="display mt-2 text-4xl text-ink md:text-5xl">{current.title}</h3>
                <p className="mt-3 text-muted">{current.summary}</p>
                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink">
                  <span>{current.days} {tours.days}</span>
                  <span>{current.level}</span>
                  <span><span className="inline-block first-letter:uppercase">{tours.from}</span> ${current.price.toLocaleString()}</span>
                </div>
                <a
                  href={`/tours/${current.slug}`}
                  onClick={(e) => {
                    e.preventDefault()
                    onOpen(current.slug)
                  }}
                  className="group mt-6 inline-flex min-h-12 items-center gap-3 bg-ocean px-6 font-medium text-sand transition-colors duration-200 hover:bg-teal"
                >
                  {buttons.seeJourney}
                  <svg className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </a>
              </motion.article>
            </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
