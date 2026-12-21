import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { img } from '../data/content'
import { useContent } from '../lib/store'
import { ChapterMark } from './Manifesto'

export default function Testimonials() {
  const { testimonials, site } = useContent()
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const t = testimonials[i % Math.max(1, testimonials.length)]
  const go = (d) => setI((v) => (v + d + testimonials.length) % testimonials.length)

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setTimeout(() => go(1), 8000)
    return () => clearTimeout(id)
  }, [i, paused])

  return (
    <section
      id="voices"
      aria-labelledby="voices-title"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="grain relative overflow-hidden bg-ocean px-5 py-24 text-sand md:px-10 md:py-40"
    >
      <img src={img('1606312563142-6647e31eaf6b', 1920)} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-15 mix-blend-luminosity" />
      <div className="relative mx-auto max-w-[1600px]">
        <div className="flex items-center justify-between">
          <ChapterMark n="07" title={site.sections.testimonials.chapter} light />
          <h2 id="voices-title" className="sr-only">Testimonials</h2>
          <p className="eyebrow tabular-nums text-sand/70">
            {String(i + 1).padStart(2, '0')} / {String(testimonials.length).padStart(2, '0')}
          </p>
        </div>

        <div className="mt-14 min-h-[22rem] md:mt-20 md:min-h-[26rem]" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.figure
              key={i}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <blockquote className="display max-w-6xl text-4xl leading-[1.08] md:text-[4.4vw]">
                <span className="text-sun">&ldquo;</span>
                {t.quote.split(' ').map((w, k) => (
                  <span key={k} className="inline-block overflow-hidden align-bottom">
                    <motion.span
                      className="inline-block pr-[0.22em]"
                      initial={{ y: '100%' }}
                      animate={{ y: 0 }}
                      transition={{ duration: 0.8, delay: k * 0.018, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {w}
                    </motion.span>
                  </span>
                ))}
                <span className="text-sun">&rdquo;</span>
              </blockquote>
              <figcaption className="mt-10 flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sun text-sm font-bold text-deep" aria-hidden="true">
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

        <div className="mt-10 flex items-center gap-3">
          <button onClick={() => go(-1)} aria-label="Previous story" className="flex h-12 w-12 items-center justify-center rounded-full border border-sand/40 transition-colors hover:bg-sand hover:text-deep">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6" /></svg>
          </button>
          <button onClick={() => go(1)} aria-label="Next story" className="flex h-12 w-12 items-center justify-center rounded-full border border-sand/40 transition-colors hover:bg-sand hover:text-deep">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
          <div className="ml-4 flex gap-2">
            {testimonials.map((_, k) => (
              <button
                key={k}
                onClick={() => setI(k)}
                aria-label={`Show story ${k + 1}`}
                aria-current={k === i}
                className="flex h-11 w-8 items-center"
              >
                <span className={`block h-0.5 w-full transition-colors ${k === i ? 'bg-sun' : 'bg-sand/30'}`} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
