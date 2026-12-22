import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { img } from '../lib/media'
import { useNear } from '../lib/near'
import { useContent } from '../lib/store'
import { byRoute } from '../lib/route'
import { Heading, Lines } from './Rich'
import ChapterLine from './ChapterLine'
import { HeartButton } from './Account'
import { PlayButton, Progress, StepButton } from './Controls'
import { useAutoplay } from '../lib/autoplay'

const filters = ['all', 'short', 'long', 'easy']

export default function Journeys({ onOpen }) {
  const root = useRef(null)
  const { journeys, site } = useContent()
  const { tours: w, buttons } = site.words
  const sec = site.sections.journeys
  const [filter, setFilter] = useState('all')

  // Same order as the Atlas route (west to east), so the list and the map read alike.
  const matching = byRoute(journeys).filter((j) =>
    filter === 'short' ? j.days < 10 : filter === 'long' ? j.days >= 10 : filter === 'easy' ? j.level.startsWith('Easy') : true,
  )

  // A few tours at a time; the list moves on by itself until every tour has had its turn.
  const per = sec.perPage
  const pages = Math.max(1, Math.ceil(matching.length / per))
  const [turn, setTurn] = useState(0)
  const page = turn % pages
  const go = (p) => setTurn((p + pages) % pages)
  const shown = matching.slice(page * per, page * per + per)
  const { playing, running, toggle, hold } = useAutoplay(root, { seconds: sec.seconds, step: `${filter}-${page}`, next: () => go(page + 1), enabled: pages > 1 })

  // Keep the room of a full page, so a short last page doesn't move everything below it.
  const box = useRef(null)
  const [tallest, setTallest] = useState(0)
  useEffect(() => {
    const fit = () => setTallest(0)
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  useEffect(() => {
    const id = setTimeout(() => setTallest((h) => Math.max(h, box.current?.firstElementChild?.offsetHeight || 0)), 600)
    return () => clearTimeout(id)
  }, [page, filter, tallest])

  // Warm the photos of this page and the next, so the reveal beside each title never opens empty.
  // Only a mouse can open them, so phones skip the download.
  const near = useNear(root)
  useEffect(() => {
    if (!near || !window.matchMedia('(hover: hover)').matches) return
    const next = ((page + 1) % pages) * per
    ;[...shown, ...matching.slice(next, next + per)].forEach((j) => {
      const im = new Image()
      im.src = img(j.image, 400, 300)
    })
  }, [near, journeys, filter, page, pages, per])

  return (
    <section ref={root} id="journeys" aria-labelledby="journeys-title" className="relative bg-sand px-5 pb-28 pt-10 md:px-10 md:pb-48 md:pt-14">
      <div className="mx-auto max-w-[1600px]">
        <ChapterLine n="04" title={sec.chapter} />
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="journeys-title" className="display text-6xl text-ink md:text-8xl">
              <Heading h={sec} count={journeys.length} />
            </h2>
          </div>
          <div role="radiogroup" aria-label="Filter journeys" className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <button
                key={f}
                role="radio"
                aria-checked={filter === f}
                onClick={() => {
                  setFilter(f)
                  setTurn(0)
                }}
                className={`min-h-11 rounded-full border px-4 text-sm transition-colors duration-200 ${
                  filter === f ? 'border-ocean bg-ocean text-sand' : 'border-ink/20 text-ink hover:border-ocean'
                }`}
              >
                {w[f]}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mt-14">
          <div ref={box} style={{ minHeight: pages > 1 ? tallest : 0 }}>
          <AnimatePresence mode="wait" initial={false}>
          <motion.ul key={`${filter}-${page}`} exit={{ opacity: 0, transition: { duration: 0.3 } }} className="border-t border-ink/15" {...hold}>
              {shown.map((j, i) => (
                <motion.li
                  key={j.slug}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-3 border-b border-ink/15"
                >
                  <a
                    href={`/tours/${j.slug}`}
                    onClick={(e) => {
                      e.preventDefault()
                      onOpen(j.slug)
                    }}
                    className="group grid min-w-0 flex-1 grid-cols-[auto_1fr] items-center gap-x-5 gap-y-2 py-6 md:grid-cols-[2.5rem_minmax(0,2fr)_minmax(0,1fr)_4rem_6.5rem_2.75rem] lg:grid-cols-[4rem_minmax(0,2fr)_minmax(0,0.8fr)_7rem_8rem_3rem] md:py-8"
                  >
                    <img src={img(j.image, 200, 200)} alt="" className="h-16 w-16 rounded-sm object-cover md:hidden" loading="lazy" />
                    <span className="relative hidden h-full md:block">
                      <span className="eyebrow absolute left-0 top-1/2 -translate-y-1/2 text-muted transition-opacity duration-300 group-hover:opacity-0 group-focus-visible:opacity-0">
                        {String(page * per + i + 1).padStart(2, '0')}
                      </span>
                      {/* Photo opens beside the title only while the row is hovered (or keyboard-focused). */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-0 top-1/2 z-10 h-20 w-32 -translate-y-1/2 overflow-hidden rounded-sm opacity-0 shadow-lg shadow-deep/20 transition-[clip-path,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] [clip-path:inset(0_100%_0_0)] group-hover:opacity-100 group-hover:[clip-path:inset(0_0_0_0)] group-focus-visible:opacity-100 group-focus-visible:[clip-path:inset(0_0_0_0)] motion-reduce:transition-none"
                      >
                        <img
                          src={img(j.image, 400, 300)}
                          alt=""
                          loading="lazy"
                          className="h-full w-full scale-110 object-cover transition-transform duration-700 ease-out group-hover:scale-100 group-focus-visible:scale-100"
                        />
                      </span>
                    </span>
                    <span>
                      <span className="eyebrow block text-teal md:hidden">{j.region}</span>
                      <span className="display block text-3xl text-ink transition-[transform,color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:text-teal md:text-4xl lg:text-[2.9rem] md:group-hover:translate-x-16 md:group-focus-visible:translate-x-16 motion-reduce:transition-none">
                        {j.title}
                      </span>
                    </span>
                    <span className="col-span-2 text-sm text-muted md:col-span-1">
                      <span className="hidden md:inline">{j.place === j.region ? j.region : `${j.place}, ${j.region}`}</span>
                      <span className="md:hidden">{j.days} {w.days} · {j.level} · {w.from} ${j.price.toLocaleString()}</span>
                    </span>
                    <span className="hidden text-sm text-ink md:block">{j.days} {w.days}</span>
                    <span className="hidden text-sm text-ink md:block">{w.from} ${j.price.toLocaleString()}</span>
                    <span className="hidden h-11 w-11 items-center justify-center rounded-full border border-ink/20 transition-colors duration-300 group-hover:border-ocean group-hover:bg-ocean group-hover:text-sand md:flex">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                    </span>
                  </a>
                  <HeartButton slug={j.slug} />
                </motion.li>
              ))}
          </motion.ul>
          </AnimatePresence>
          </div>
          {pages > 1 && (
            <div className="mt-8 flex items-center gap-3">
              <StepButton to="prev" label="Previous tours" onClick={() => go(page - 1)} />
              <StepButton to="next" label="More tours" onClick={() => go(page + 1)} />
              <PlayButton playing={playing} onClick={toggle} what="the tour list" />
              <div className="ml-2 hidden flex-1 sm:block"><Progress running={running} seconds={sec.seconds} step={`${filter}-${page}`} /></div>
              <p className="ml-auto tabular-nums text-muted sm:ml-4">
                {page * per + 1} to {page * per + shown.length} of {matching.length}
              </p>
            </div>
          )}
          {journeys.length > per && (
            <a href="/tours" className="group mt-10 inline-flex min-h-12 items-center gap-3 bg-ocean px-7 font-medium text-sand transition-colors duration-200 hover:bg-teal">
              {buttons.seeAll.replaceAll('{count}', journeys.length)}
              <svg className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
