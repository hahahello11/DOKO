import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { lengthOf, priceOf } from '../lib/estimate'
import { img, srcSet } from '../lib/media'
import { useAutoplay } from '../lib/autoplay'
import { useNear } from '../lib/near'
import { useContent } from '../lib/store'
import { Heading, Lines } from './Rich'
import ChapterLine from './ChapterLine'
import { PlayButton, Progress, StepButton } from './Controls'

const SIZES = [600, 1000, 1600]
const FRAME = '(min-width:1024px) 66vw, (min-width:640px) 100vw, 75vw' // phones are sharp enough with less, and it arrives sooner

/** One place at a time. Changes by itself (seconds are set in the admin), by button, swipe or place marker. */
export default function Destinations({ onOpen }) {
  const root = useRef(null)
  const { homeJourneys, site } = useContent()
  const { tours } = site.words
  const sec = site.sections.destinations
  const places = homeJourneys
  const n = places.length
  const [i, setI] = useState(0)
  const at = i % n // the admin may remove a place while the page is open
  const j = places[at]
  const go = (k) => setI((k + n) % n)
  const [arrived, setArrived] = useState('') // a place's time starts once its photo has loaded
  const { playing, running, toggle } = useAutoplay(root, { seconds: sec.seconds, step: at, next: () => go(at + 1), enabled: n > 1 && arrived === j.slug })

  // Fetch the neighbours early so a change never opens on an empty frame.
  const near = useNear(root)
  useEffect(() => {
    if (!near) return
    for (const k of [at + 1, at - 1]) {
      const p = places[(k + n) % n]
      const im = new Image()
      im.sizes = FRAME
      im.srcset = srcSet(p.image, SIZES)
      im.src = img(p.image, 1000)
    }
  }, [near, at, homeJourneys])

  const touch = useRef(null)
  const onTouchEnd = (e) => {
    if (!touch.current) return
    const dx = e.changedTouches[0].clientX - touch.current.x
    const dy = e.changedTouches[0].clientY - touch.current.y
    touch.current = null
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1))
  }

  return (
    <section ref={root} id="destinations" aria-labelledby="dest-title" className="relative overflow-hidden bg-ocean px-5 pb-20 pt-10 text-sand md:px-10 md:pb-28 md:pt-14">
      <div className="mx-auto max-w-[1600px]">
        <ChapterLine of="destinations" title={sec.chapter} light className="mb-14 md:mb-16" />
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4 lg:flex lg:flex-col lg:justify-between">
            <div>
              <h2 id="dest-title" className="display text-6xl md:text-8xl lg:text-[6.2vw] 2xl:text-[6.5rem]">
                <Heading h={sec} count={n} />
              </h2>
              <p className="mt-6 max-w-sm text-sand/80">
                <Lines text={sec.intro} count={n} />
              </p>
            </div>
            <p className="display mt-10 hidden text-2xl text-sand/70 lg:block" aria-hidden="true">
              <span className="text-5xl text-brass">{at + 1}</span> of {n}
            </p>
          </div>

          <div role="group" aria-roledescription="carousel" aria-label="Places" className="min-w-0 lg:col-span-8">
            <a
              href={`/tours/${j.slug}`}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return
                e.preventDefault()
                onOpen(j.slug)
              }}
              onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
              onTouchEnd={onTouchEnd}
              aria-label={`${j.place}, ${j.region}: ${j.title}. ${lengthOf(j, tours)} View journey.`}
              className="group relative block h-[62svh] max-h-[46rem] min-h-[24rem] touch-pan-y overflow-hidden bg-deep"
            >
              <AnimatePresence initial={false}>
                <motion.div
                  key={j.slug}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, zIndex: 1 }}
                  exit={{ opacity: 0, zIndex: 0 }}
                  transition={{ duration: 0.8, ease: 'easeInOut' }}
                  className="absolute inset-0"
                >
                  <motion.img
                    loading={near ? 'eager' : 'lazy'}
                    sizes={FRAME}
                    srcSet={srcSet(j.image, SIZES)}
                    src={img(j.image, 1000)}
                    onLoad={() => setArrived(j.slug)}
                    onError={() => setArrived(j.slug)}
                    alt={j.alt}
                    initial={{ scale: 1.07 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: sec.seconds + 1.5, ease: 'linear' }}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 p-6 md:p-10">
                    <div>
                      <p>{j.region}</p>
                      <h3 className="display mt-1 text-6xl md:text-8xl">{j.place}</h3>
                      <p className="mt-3 max-w-md text-sand/85">{j.kicker}</p>
                    </div>
                    <span className="hidden shrink-0 border-b border-sand/50 pb-1 transition-colors duration-300 group-hover:border-brass group-hover:text-brass md:block">
                      {[lengthOf(j, tours), priceOf(j, tours)].filter(Boolean).join(', ')}
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </a>

            {n > 1 && (
              <div className="mt-6 flex items-center gap-3">
                <StepButton to="prev" label="Previous place" onClick={() => go(at - 1)} light />
                <StepButton to="next" label="Next place" onClick={() => go(at + 1)} light />
                <PlayButton playing={playing} onClick={toggle} what="the places slider" light />
                {n <= 16 ? (
                  <div className="ml-2 hidden min-w-0 flex-1 gap-2 sm:flex">
                    {places.map((p, k) => (
                      <button
                        key={p.slug}
                        type="button"
                        onClick={() => go(k)}
                        aria-label={`Show ${p.place}`}
                        aria-current={k === at}
                        title={p.place}
                        className="group/m flex h-12 min-w-0 flex-1 items-center"
                      >
                        {k === at && running ? (
                          <Progress running seconds={sec.seconds} step={at} light />
                        ) : (
                          <span className={`block h-px w-full transition-colors duration-300 ${k === at ? 'bg-brass' : 'bg-sand/25 group-hover/m:bg-sand'}`} />
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="ml-2 hidden flex-1 sm:block"><Progress running={running} seconds={sec.seconds} step={at} light /></div>
                )}
                <p className="ml-auto tabular-nums text-sand/75 lg:hidden">{at + 1} of {n}</p>
              </div>
            )}
            {/* Spoken only when the visitor is in control, not on every automatic change. */}
            <p className="sr-only" aria-live={running ? 'off' : 'polite'}>{j.place}, {at + 1} of {n}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
