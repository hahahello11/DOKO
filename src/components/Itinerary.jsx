import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { img } from '../lib/media'
import { useContent } from '../lib/store'
import { byRoute } from '../lib/route'
import { StepButton } from './Controls'
import ChapterLine from './ChapterLine'


export default function Itinerary({ onOpen }) {
  const root = useRef(null)
  const { featured: main, journeys, site } = useContent()
  const { tourPage, buttons } = site.words
  const sec = site.sections.itinerary
  // Opens on the admin's featured journey; the visitor can switch to any other.
  const [picked, setPicked] = useState(null)
  const places = byRoute(journeys)
  const featured = places.find((j) => j.slug === picked) || main
  const at = places.findIndex((j) => j.slug === featured.slug)
  const [active, setActive] = useState(0) // follows scrolling
  const [hovered, setHovered] = useState(null) // pointer or keyboard focus wins while set
  const pick = (slug) => {
    setPicked(slug)
    setActive(0)
    setHovered(null)
  }
  const step = (d) => pick(places[(at + d + places.length) % places.length].slug)
  const shown = Math.min(hovered ?? active, featured.itinerary.length - 1)

  useGSAP(
    () => {
      root.current.querySelectorAll('[data-day]').forEach((el, i) => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top 55%',
          end: 'bottom 55%',
          onToggle: (self) => self.isActive && setActive(i),
        })
      })
    },
    { scope: root, dependencies: [featured.slug, featured.itinerary.length], revertOnUpdate: true },
  )

  const day = featured.itinerary[shown]

  return (
    <section ref={root} id="itinerary" aria-labelledby="itin-title" className="relative bg-deep text-sand">
      <div className="px-5 py-10 md:px-10 md:py-14">
        <ChapterLine n="05" title={sec.chapter} light className="mx-auto max-w-[1600px]" />
      </div>
      <div className="mx-auto grid max-w-[1600px] lg:grid-cols-2">
        <div className="relative h-[60vh] overflow-hidden lg:sticky lg:top-0 lg:h-screen">
          <AnimatePresence initial={false}>
            <motion.img
              loading="lazy"
              key={featured.slug + shown}
              src={img(day.image, 1400)}
              alt={featured.alt}
              initial={{ opacity: 0, scale: 1.12 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/20 to-deep/40" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6 md:p-10">
            <div>
              <p className="eyebrow text-brass">{tourPage.day}</p>
              <AnimatePresence mode="wait">
                <motion.p
                  key={day.day}
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -40, opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="display whitespace-nowrap text-6xl lining-nums tabular-nums md:text-8xl xl:text-9xl"
                >
                  {day.day}
                </motion.p>
              </AnimatePresence>
            </div>
            <ol className="flex gap-1.5 pb-4" aria-hidden="true">
              {featured.itinerary.map((d, i) => (
                <li key={d.day} className={`h-1 rounded-full transition-all duration-500 ${i === shown ? 'w-8 bg-brass' : 'w-3 bg-sand/30'}`} />
              ))}
            </ol>
          </div>
        </div>

        <div className="relative px-5 py-20 md:px-14 lg:pb-[30vh] lg:pt-[12vh]">
          {places.length > 1 && (
            <div className="mb-14 flex items-end gap-3">
              <label className="min-w-0 flex-1 text-[0.95rem] text-sand/75">
                {sec.pick}
                <span className="relative mt-1 block">
                  <select
                    value={featured.slug}
                    onChange={(e) => pick(e.target.value)}
                    className="display min-h-12 w-full cursor-pointer appearance-none truncate border-b border-sand/35 bg-transparent pr-9 text-3xl text-sand transition-colors hover:border-brass"
                  >
                    {places.map((j) => (
                      <option key={j.slug} value={j.slug} className="bg-deep font-sans text-base text-sand">
                        {j.place === j.region ? j.place : `${j.place}, ${j.region}`}
                      </option>
                    ))}
                  </select>
                  <svg className="pointer-events-none absolute right-1 top-1/2 h-5 w-5 -translate-y-1/2 text-brass" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                </span>
              </label>
              <StepButton to="prev" label="Previous itinerary" onClick={() => step(-1)} light />
              <StepButton to="next" label="Next itinerary" onClick={() => step(1)} light />
            </div>
          )}
          <h2 id="itin-title" className="display text-5xl md:text-7xl">
            {featured.title}
          </h2>
          <p className="mt-6 max-w-lg text-sand/75">{featured.summary}</p>

          <ol className="mt-16 space-y-4" onMouseLeave={() => setHovered(null)}>
            {featured.itinerary.map((d, i) => {
              const on = i === shown
              return (
                <li
                  key={d.day}
                  data-day
                  tabIndex={0}
                  aria-current={on ? 'step' : undefined}
                  onMouseEnter={() => setHovered(i)}
                  onFocus={() => setHovered(i)}
                  onBlur={() => setHovered(null)}
                  className={`relative cursor-default rounded-r-sm border-l-2 py-10 pl-6 outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-brass/60 md:pl-10 ${
                    on ? 'border-sand/15 bg-sand/[0.04]' : 'border-sand/15'
                  }`}
                >
                  {/* Gold bar grows along the edge of the highlighted day. */}
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[2px] top-0 w-[2px] bg-brass transition-[height] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${on ? 'h-full' : 'h-0'}`}
                  />
                  <p className="eyebrow text-brass">{tourPage.day} {d.day}</p>
                  <h3 className={`display mt-3 text-4xl transition-colors duration-300 md:text-5xl ${on ? 'text-sand' : 'text-sand/60'}`}>
                    {d.title}
                  </h3>
                  <p className={`mt-4 max-w-md transition-colors duration-300 ${on ? 'text-sand/85' : 'text-sand/60'}`}>{d.text}</p>
                </li>
              )
            })}
          </ol>

          <a
            href={`/tours/${featured.slug}`}
            onClick={(e) => {
              e.preventDefault()
              onOpen(featured.slug)
            }}
            className="group mt-12 inline-flex min-h-12 items-center gap-3 bg-sand px-6 font-medium text-deep transition-colors duration-200 hover:bg-brass"
          >
            {buttons.fullDetails}
            <svg className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </a>
        </div>
      </div>
    </section>
  )
}
