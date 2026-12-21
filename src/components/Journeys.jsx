import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { img } from '../data/content'
import { useContent } from '../lib/store'
import { byRoute } from '../lib/route'
import { Heading, Lines } from './Rich'
import { ChapterMark } from './Manifesto'
import { HeartButton } from './Account'

const filters = [
  { id: 'all', label: 'All' },
  { id: 'short', label: 'Under 10 days' },
  { id: 'long', label: '10+ days' },
  { id: 'easy', label: 'Gentle pace' },
]

export default function Journeys({ onOpen }) {
  const { journeys, site } = useContent()
  const sec = site.sections.journeys
  const [filter, setFilter] = useState('all')

  // Warm the preview photos so the reveal beside each title never opens empty.
  useEffect(() => {
    journeys.forEach((j) => {
      const im = new Image()
      im.src = img(j.image, 400, 300)
    })
  }, [journeys])

  // Same order as the Atlas route (west to east), so the list and the map read alike.
  const shown = byRoute(journeys).filter((j) =>
    filter === 'short' ? j.days < 10 : filter === 'long' ? j.days >= 10 : filter === 'easy' ? j.level.startsWith('Easy') : true,
  )

  return (
    <section id="journeys" aria-labelledby="journeys-title" className="relative bg-sand px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto max-w-[1600px]">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <ChapterMark n="04" title={sec.chapter} />
            <h2 id="journeys-title" className="display mt-6 text-6xl text-ink md:text-8xl">
              <Heading h={sec} accentClass="text-teal" count={journeys.length} />
            </h2>
          </div>
          <div role="radiogroup" aria-label="Filter journeys" className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <button
                key={f.id}
                role="radio"
                aria-checked={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`min-h-11 rounded-full border px-4 text-sm transition-colors duration-200 ${
                  filter === f.id ? 'border-ocean bg-ocean text-sand' : 'border-ink/20 text-ink hover:border-ocean'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mt-14">
          <ul className="border-t border-ink/15">
            <AnimatePresence initial={false}>
              {shown.map((j, i) => (
                <motion.li
                  key={j.slug}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="flex items-center gap-3 border-b border-ink/15"
                >
                  <a
                    href={`#/journey/${j.slug}`}
                    onClick={(e) => {
                      e.preventDefault()
                      onOpen(j.slug)
                    }}
                    className="group grid flex-1 grid-cols-[auto_1fr] items-center gap-x-5 gap-y-2 py-6 md:grid-cols-[4rem_2fr_0.8fr_7rem_8rem_3rem] md:py-8"
                  >
                    <img src={img(j.image, 200, 200)} alt="" className="h-16 w-16 rounded-sm object-cover md:hidden" loading="lazy" />
                    <span className="relative hidden h-full md:block">
                      <span className="eyebrow absolute left-0 top-1/2 -translate-y-1/2 text-muted transition-opacity duration-300 group-hover:opacity-0 group-focus-visible:opacity-0">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {/* Photo opens beside the title only while the row is hovered (or keyboard-focused). */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-0 top-1/2 z-10 h-20 w-32 -translate-y-1/2 overflow-hidden rounded-sm opacity-0 shadow-lg shadow-deep/20 transition-[clip-path,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] [clip-path:inset(0_100%_0_0)] group-hover:opacity-100 group-hover:[clip-path:inset(0_0_0_0)] group-focus-visible:opacity-100 group-focus-visible:[clip-path:inset(0_0_0_0)] motion-reduce:transition-none"
                      >
                        <img
                          src={img(j.image, 400, 300)}
                          alt=""
                          className="h-full w-full scale-110 object-cover transition-transform duration-700 ease-out group-hover:scale-100 group-focus-visible:scale-100"
                        />
                      </span>
                    </span>
                    <span>
                      <span className="eyebrow block text-teal md:hidden">{j.region}</span>
                      <span className="display block text-3xl text-ink transition-[transform,color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:italic group-hover:text-teal md:text-[2.6rem] md:group-hover:translate-x-16 md:group-focus-visible:translate-x-16 motion-reduce:transition-none">
                        {j.title}
                      </span>
                    </span>
                    <span className="col-span-2 text-sm text-muted md:col-span-1">
                      <span className="hidden md:inline">{j.place === j.region ? j.region : `${j.place}, ${j.region}`}</span>
                      <span className="md:hidden">{j.days} days · {j.level} · from ${j.price.toLocaleString()}</span>
                    </span>
                    <span className="hidden text-sm text-ink md:block">{j.days} days</span>
                    <span className="hidden text-sm text-ink md:block">from ${j.price.toLocaleString()}</span>
                    <span className="hidden h-11 w-11 items-center justify-center rounded-full border border-ink/20 transition-colors duration-300 group-hover:border-ocean group-hover:bg-ocean group-hover:text-sand md:flex">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                    </span>
                  </a>
                  <HeartButton slug={j.slug} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      </div>
    </section>
  )
}
