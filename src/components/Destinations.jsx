import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { img, srcSet } from '../data/content'
import { useContent } from '../lib/store'
import { byRoute } from '../lib/route'
import { Heading, Lines } from './Rich'
import { ChapterMark } from './Manifesto'

// Asymmetric rhythm: panel widths and vertical offsets vary so the strip reads like a contact sheet.
const layout = [
  'lg:w-[34vw] lg:h-[72vh] lg:self-start',
  'lg:w-[26vw] lg:h-[52vh] lg:self-end',
  'lg:w-[40vw] lg:h-[64vh] lg:self-center',
  'lg:w-[24vw] lg:h-[58vh] lg:self-start',
  'lg:w-[32vw] lg:h-[70vh] lg:self-end',
]

export default function Destinations({ onOpen }) {
  const root = useRef(null)
  const track = useRef(null)
  const { journeys, site } = useContent()
  const sec = site.sections.destinations

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const el = track.current
        const distance = () => el.scrollWidth - window.innerWidth
        const tween = gsap.to(el, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: root.current,
            pin: true,
            scrub: 0.8,
            start: 'top top',
            end: () => `+=${distance()}`,
            invalidateOnRefresh: true,
          },
        })
        gsap.utils.toArray('[data-par]', el).forEach((image) => {
          gsap.fromTo(
            image,
            { xPercent: -10 },
            {
              xPercent: 10,
              ease: 'none',
              scrollTrigger: { trigger: image.parentElement, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
            },
          )
        })
        gsap.to('[data-progress]', {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top top', end: () => `+=${distance()}`, scrub: true },
        })
      })
    },
    { scope: root, dependencies: [journeys.length], revertOnUpdate: true },
  )

  return (
    <section ref={root} id="destinations" aria-labelledby="dest-title" className="relative overflow-hidden bg-ocean text-sand lg:h-screen">
      <div
        ref={track}
        className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 py-24 will-change-transform lg:h-full lg:snap-none lg:items-stretch lg:gap-[4vw] lg:overflow-visible lg:px-[6vw] lg:py-[12vh]"
      >
        <div className="flex w-[80vw] shrink-0 snap-start flex-col justify-between lg:w-[30vw]">
          <ChapterMark n="02" title={sec.chapter} light />
          <div>
            <h2 id="dest-title" className="display text-6xl md:text-8xl lg:text-[7vw]">
              <Heading h={sec} accentClass="text-sun" count={journeys.length} />
            </h2>
            <p className="mt-6 max-w-sm text-sand/80">
              <Lines text={sec.intro} count={journeys.length} />
            </p>
          </div>
          <p className="eyebrow hidden items-center gap-3 text-sand/70 lg:flex">
            Scroll
            <svg className="h-4 w-8" viewBox="0 0 32 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M0 8h30M24 2l6 6-6 6" /></svg>
          </p>
        </div>

        {byRoute(journeys).map((j, i) => (
          <a
            key={j.slug}
            href={`#/journey/${j.slug}`}
            onClick={(e) => {
              e.preventDefault()
              onOpen(j.slug)
            }}
            className={`group relative block h-[62vh] w-[78vw] shrink-0 snap-start overflow-hidden rounded-sm sm:w-[52vw] ${layout[i % layout.length]}`}
            aria-label={`${j.place}, ${j.region}: ${j.title}. ${j.days} days. View journey.`}
          >
            <img
              data-par
              src={img(j.image, 1200)}
              srcSet={srcSet(j.image, [600, 900, 1400])}
              sizes="(min-width:1024px) 40vw, 80vw"
              alt={j.alt}
              loading={i < 2 ? 'eager' : 'lazy'}
              className="absolute inset-0 h-full w-[124%] max-w-none -translate-x-[12%] object-cover transition-[filter] duration-700 group-hover:brightness-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-deep/85 via-deep/5 to-deep/45" />
            <div className="absolute inset-x-0 top-0 flex justify-between p-5">
              <span className="eyebrow text-sand/90">{String(i + 1).padStart(2, '0')}</span>
              <span className="eyebrow text-sand/90">{j.region}</span>
            </div>
            <div className="absolute inset-x-0 bottom-0 p-5 md:p-7">
              <h3 className="display text-5xl leading-none md:text-6xl">{j.place}</h3>
              <div className="mt-3 flex items-end justify-between gap-4">
                <p className="max-w-[16rem] text-sm text-sand/85">{j.kicker}</p>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-sand/50 transition-colors duration-300 group-hover:border-sun group-hover:bg-sun group-hover:text-deep">
                  <svg className="h-4 w-4 -rotate-45 transition-transform duration-300 group-hover:rotate-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </span>
              </div>
            </div>
          </a>
        ))}
        <div className="w-px shrink-0 lg:w-[2vw]" aria-hidden="true" />
      </div>
      <div className="absolute inset-x-[6vw] bottom-8 hidden h-px bg-sand/20 lg:block" aria-hidden="true">
        <div data-progress className="h-full origin-left scale-x-0 bg-sun" />
      </div>
    </section>
  )
}
