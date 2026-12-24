import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { img, srcSet } from '../lib/media'
import { useContent } from '../lib/store'
import { useAutoplay } from '../lib/autoplay'
import ChapterLine from './ChapterLine'
import { PlayButton, Progress, StepButton } from './Controls'
import ShareStory from './ShareStory'

/** One story at a time, set like a page in a book: a tall photo, generous paper, quiet controls. */
export default function Testimonials() {
  const { testimonials, site } = useContent()
  const sec = site.sections.testimonials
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
    seconds: sec.seconds,
    step: at,
    next: () => go(1),
    enabled: n > 1 && !writing,
  })

  return (
    <section ref={root} id="voices" aria-labelledby="voices-title" aria-roledescription="carousel" className="relative overflow-hidden bg-shell px-5 pb-24 pt-10 md:px-10 md:pb-40 md:pt-14">
      <div className="mx-auto max-w-[1600px]">
        <ChapterLine of="testimonials" title={sec.chapter} />
        <h2 id="voices-title" className="sr-only">{sec.chapter}</h2>

        <div className="grid gap-10 md:grid-cols-12 md:gap-8">
          {sec.photo && (
            <div className="md:col-span-5 lg:col-span-4">
              <img
                src={img(sec.photo, 900)}
                srcSet={srcSet(sec.photo, [500, 900, 1300])}
                sizes="(min-width:1024px) 30vw, (min-width:768px) 40vw, 80vw"
                alt=""
                loading="lazy"
                className="aspect-[3/2] w-full rounded-sm object-cover md:aspect-[4/5]"
              />
            </div>
          )}

          <div className={`flex flex-col ${sec.photo ? 'md:col-span-7 lg:col-start-6' : 'md:col-span-10 md:col-start-2'}`}>
            <div {...press} className="min-h-[21rem] flex-1 [-webkit-touch-callout:none] md:min-h-[24rem] [@media(hover:none)]:select-none" aria-live={running ? 'off' : 'polite'}>
              <span aria-hidden="true" className="display block h-12 text-8xl leading-none text-brass md:h-16 md:text-9xl">&ldquo;</span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.figure
                  key={t.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                >
                  <blockquote className={`display max-w-4xl text-pretty text-ink ${t.quote.length > 200 ? 'text-2xl leading-[1.3] md:text-[2.1vw]' : 'text-[1.9rem] leading-[1.22] md:text-[2.9vw]'}`}>{t.quote}</blockquote>
                  <figcaption className="mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span className="display text-2xl italic text-teal">{t.name}</span>
                    <span className="text-muted">{t.trip}</span>
                  </figcaption>
                </motion.figure>
              </AnimatePresence>
            </div>

            {n > 1 && <div className="mt-10"><Progress running={running} seconds={sec.seconds} step={at} /></div>}
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-5">
              {n > 1 && (
                <>
                  <StepButton to="prev" label="Previous story" onClick={() => go(-1)} />
                  <StepButton to="next" label="Next story" onClick={() => go(1)} />
                  <PlayButton playing={playing} onClick={toggle} what="the stories" />
                  <p className="ml-1 whitespace-nowrap tabular-nums text-muted">{at + 1} of {n}</p>
                </>
              )}
              <div className="ml-auto"><ShareStory onOpenChange={setWriting} /></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
