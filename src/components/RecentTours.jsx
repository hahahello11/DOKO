import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { img, srcSet } from '../lib/media'
import { useAutoplay } from '../lib/autoplay'
import { useNear } from '../lib/near'
import { useContent } from '../lib/store'
import ChapterLine from './ChapterLine'
import { PlayButton, Progress, StepButton } from './Controls'
import { Heading, Lines } from './Rich'

const SIZES = [600, 900, 1200, 1600]
// Phones have very sharp screens. Asking for a little less makes the photo arrive much sooner and looks the same.
const FRAME = '(min-width:1024px) 66vw, (min-width:640px) 100vw, 70vw'

/** Photos from recent tours, one large at a time. They change by themselves and wait while one is held. */
export default function RecentTours() {
  const root = useRef(null)
  const { recent, sections } = useContent().site
  const sec = sections.recent
  const { photos } = recent
  const n = photos.length
  const [i, setI] = useState(0)
  const at = i % n // the admin may remove a photo while the page is open
  const p = photos[at]
  const go = (k) => setI((k + n) % n)
  const [arrived, setArrived] = useState(-1) // the photo that has loaded: its time starts then, however slow the connection
  const { playing, running, toggle, press } = useAutoplay(root, { seconds: sec.seconds, step: at, next: () => go(at + 1), enabled: n > 1 && arrived === at })
  // The photos that come next, as small ones beside the large one.
  const coming = Array.from({ length: Math.min(3, n - 1) }, (_, k) => (at + 1 + k) % n)

  const near = useNear(root)
  useEffect(() => {
    if (!near || n < 2) return
    const next = photos[(at + 1) % n].image
    const im = new Image()
    im.sizes = FRAME
    im.srcset = srcSet(next, SIZES) || ''
    im.src = img(next, 900)
  }, [near, at, n, photos])

  const touch = useRef(null)
  const onTouchEnd = (e) => {
    if (!touch.current) return
    const dx = e.changedTouches[0].clientX - touch.current.x
    const dy = e.changedTouches[0].clientY - touch.current.y
    touch.current = null
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1))
  }

  return (
    <section ref={root} id="recent" aria-labelledby="recent-title" className="relative overflow-hidden bg-shell px-5 pb-24 pt-10 md:px-10 md:pb-36 md:pt-14">
      <div className="mx-auto max-w-[1600px]">
        <ChapterLine of="recent" title={sec.chapter} />
        <div className="grid gap-8 md:grid-cols-12 md:items-end">
          <h2 id="recent-title" className="display text-6xl text-ink md:col-span-8 md:text-8xl"><Heading h={sec} /></h2>
          <p className="max-w-md text-muted md:col-span-4"><Lines text={sec.intro} /></p>
        </div>

        <div role="group" aria-roledescription="carousel" aria-label={sec.chapter} className="mt-12 grid gap-8 md:mt-16 lg:grid-cols-12 lg:gap-10">
          <div
            {...press}
            onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
            onTouchEnd={onTouchEnd}
            className="relative aspect-[4/5] touch-pan-y overflow-hidden rounded-sm bg-sand-2 [-webkit-touch-callout:none] sm:aspect-[3/2] lg:col-span-8"
          >
            <AnimatePresence initial={false}>
              <motion.img
                key={at}
                loading={near ? 'eager' : 'lazy'}
                sizes={FRAME}
                srcSet={srcSet(p.image, SIZES)}
                src={img(p.image, 900)}
                onLoad={() => setArrived(at)}
                onError={() => setArrived(at)}
                alt={p.alt}
                draggable={false}
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ opacity: { duration: 1 }, scale: { duration: sec.seconds + 1.5, ease: 'linear' } }}
                className="absolute inset-0 h-full w-full select-none object-cover"
              />
            </AnimatePresence>
          </div>

          <div className="flex flex-col lg:col-span-4">
            <div aria-live={running ? 'off' : 'polite'} className="min-h-[11rem] flex-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={at} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
                  {p.when && <p className="text-teal">{p.when}</p>}
                  <h3 className="display mt-2 text-5xl text-ink">{p.place}</h3>
                  {p.text && <p className="mt-4 max-w-md text-lg text-muted">{p.text}</p>}
                </motion.div>
              </AnimatePresence>
            </div>
            {n > 1 && (
              <>
                <div className="mt-8 hidden grid-cols-3 gap-3 lg:grid">
                  {coming.map((k) => (
                    <button key={k} type="button" onClick={() => go(k)} aria-label={`Show ${photos[k].place}`} className="group aspect-square overflow-hidden rounded-sm bg-sand-2">
                      <img loading="lazy" src={img(photos[k].image, 300, 300)} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    </button>
                  ))}
                </div>
                <div className="mt-6"><Progress running={running} seconds={sec.seconds} step={at} /></div>
                <div className="mt-5 flex items-center gap-3">
                  <StepButton to="prev" label="Previous photo" onClick={() => go(at - 1)} />
                  <StepButton to="next" label="Next photo" onClick={() => go(at + 1)} />
                  <PlayButton playing={playing} onClick={toggle} what="the photos" />
                  <p className="ml-auto tabular-nums text-muted">{at + 1} of {n}</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
