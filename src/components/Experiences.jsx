import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { img } from '../data/content'
import { useContent } from '../lib/store'
import { Heading, Lines } from './Rich'
import { ChapterMark } from './Manifesto'

export default function Experiences() {
  const root = useRef(null)
  const { experiences, site } = useContent()
  const sec = site.sections.experiences

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Layered parallax: each layer drifts at its own speed.
        gsap.utils.toArray('[data-speed]').forEach((el) => {
          const s = Number(el.dataset.speed)
          gsap.fromTo(el, { yPercent: s * 30 }, {
            yPercent: -s * 30,
            ease: 'none',
            scrollTrigger: { trigger: el.closest('[data-row]'), start: 'top bottom', end: 'bottom top', scrub: true },
          })
        })
        // Image reveal: clip opens from the bottom like a lifting shutter.
        gsap.utils.toArray('[data-reveal]').forEach((el) => {
          gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0)' }, {
            clipPath: 'inset(0% 0 0 0)',
            duration: 1.4,
            ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 85%' },
          })
        })
        gsap.utils.toArray('[data-rise]').forEach((el) => {
          gsap.from(el, { y: 60, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
        })
      })
    },
    { scope: root, dependencies: [experiences.length], revertOnUpdate: true },
  )

  return (
    <section ref={root} id="experiences" aria-labelledby="exp-title" className="relative overflow-hidden bg-shell px-5 py-24 md:px-10 md:py-40">
      <div className="mx-auto max-w-[1600px]">
        <div className="max-w-3xl">
          <ChapterMark n="06" title={sec.chapter} />
          <h2 id="exp-title" className="display mt-6 text-6xl text-ink md:text-8xl">
            <Heading h={sec} accentClass="text-teal" />
          </h2>
        </div>

        <div className="mt-20 space-y-28 md:mt-32 md:space-y-44">
          {experiences.map((e, i) => {
            const flip = i % 2 === 1
            return (
              <article key={e.n} data-row className="relative grid grid-cols-12 items-center gap-y-8 md:gap-x-8">
                <div
                  className={`relative col-span-12 md:col-span-7 ${flip ? 'md:order-2 md:col-start-6' : ''}`}
                >
                  <div data-reveal className="overflow-hidden rounded-sm">
                    <img
                      data-speed="0.25"
                      src={img(e.image, 1400, 1000)}
                      alt={e.alt}
                      loading="lazy"
                      className="aspect-[7/5] w-full scale-[1.18] object-cover"
                    />
                  </div>
                  <span
                    data-speed="-0.6"
                    aria-hidden="true"
                    className={`display pointer-events-none absolute -top-16 text-[9rem] leading-none text-sun/60 md:-top-24 md:text-[14rem] ${flip ? '-left-2 md:-left-10' : '-right-2 md:-right-10'}`}
                  >
                    {e.n}
                  </span>
                </div>
                <div
                  data-speed="-0.35"
                  className={`col-span-12 md:col-span-4 ${flip ? 'md:order-1 md:col-start-1' : 'md:col-start-9'}`}
                >
                  <div data-rise>
                    <h3 className="display text-4xl text-ink md:text-6xl">{e.title}</h3>
                    <p className="mt-5 max-w-sm text-muted">{e.text}</p>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
