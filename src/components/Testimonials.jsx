import { Fragment, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { img } from '../lib/media'
import { useContent } from '../lib/store'
import { useAutoplay } from '../lib/autoplay'
import ChapterLine from './ChapterLine'
import { PlayButton } from './Controls'
import ShareStory from './ShareStory'

export default function Testimonials() {
  const { testimonials, site } = useContent()
  const [i, setI] = useState(0)
  const root = useRef(null)
  const [writing, setWriting] = useState(false)
  const n = testimonials.length
  const at = i % n // stories come and go while the page is open
  const t = testimonials[at]
  const go = (d) => setI((at + d + n) % n)

  // Pressing and holding the story pauses it. Hovering doesn't: this section fills a laptop screen,
  // so the pointer is nearly always on it.
  const { playing, running, toggle, press } = useAutoplay(root, {
    seconds: site.sections.testimonials.seconds,
    step: at,
    next: () => go(1),
    enabled: n > 1 && !writing,
  })

  return (
    <section
      ref={root}
      id="voices"
      aria-labelledby="voices-title"
      aria-roledescription="carousel"
      className="grain relative overflow-hidden bg-ocean px-5 pb-24 pt-10 text-sand md:px-10 md:pb-40 md:pt-14"
    >
      {site.sections.testimonials.photo && <img src={img(site.sections.testimonials.photo, 1920)} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-15 mix-blend-luminosity" />}
      <div className="relative mx-auto max-w-[1600px]">
        <ChapterLine of="testimonials" title={site.sections.testimonials.chapter} light className="" />
        <h2 id="voices-title" className="sr-only">Testimonials</h2>

        <div {...press} className="mt-14 min-h-[22rem] [-webkit-touch-callout:none] md:mt-20 md:min-h-[26rem] [@media(hover:none)]:select-none" aria-live={running ? 'off' : 'polite'}>
          <AnimatePresence mode="wait">
            <motion.figure
              key={t.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <blockquote className={`display max-w-6xl leading-[1.08] ${t.quote.length > 200 ? 'text-3xl md:text-[2.8vw]' : 'text-4xl md:text-[4.4vw]'}`}>
                <span className="text-brass">&ldquo;</span>
                {t.quote.split(' ').map((w, k, all) => (
                  <Fragment key={k}><span className="inline-block overflow-hidden align-bottom">
                    <motion.span
                      className="inline-block pr-[0.02em]"
                      initial={{ y: '100%' }}
                      animate={{ y: 0 }}
                      transition={{ duration: 0.8, delay: k * 0.018, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {w}
                      {k === all.length - 1 && <span className="text-brass">&rdquo;</span>}
                    </motion.span>
                  </span>{' '}</Fragment>
                ))}
              </blockquote>
              <figcaption className="mt-10 flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brass text-sm font-bold text-deep" aria-hidden="true">
                  {t.initials}
                </span>
                <span>
                  <span className="block font-semibold">{t.name}</span>
                  <span className="block text-sm text-sand/70">{t.trip}</span>
                </span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <button onClick={() => go(-1)} aria-label="Previous story" className="flex h-12 w-12 items-center justify-center rounded-full border border-sand/40 transition-colors hover:bg-sand hover:text-deep">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6" /></svg>
          </button>
          <button onClick={() => go(1)} aria-label="Next story" className="flex h-12 w-12 items-center justify-center rounded-full border border-sand/40 transition-colors hover:bg-sand hover:text-deep">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
          {n > 1 && <PlayButton playing={playing} onClick={toggle} what="the stories" light />}
          <div className="ml-1 flex gap-2 sm:ml-4">
            {testimonials.map((_, k) => (
              <button
                key={k}
                onClick={() => setI(k)}
                aria-label={`Show story ${k + 1}`}
                aria-current={k === at}
                className="flex h-11 w-8 items-center"
              >
                <span className={`block h-0.5 w-full transition-colors ${k === at ? 'bg-brass' : 'bg-sand/30'}`} />
              </button>
            ))}
          </div>
          <p className="ml-3 hidden shrink-0 whitespace-nowrap tabular-nums text-sand/70 sm:block">
            {at + 1} of {n}
          </p>
          <div className="w-full pt-5 sm:ml-auto sm:w-auto sm:pt-0"><ShareStory onOpenChange={setWriting} /></div>
        </div>
      </div>
    </section>
  )
}
