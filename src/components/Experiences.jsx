import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { img, srcSet } from '../lib/media'
import { useContent } from '../lib/store'
import { Heading } from './Rich'
import ChapterLine from './ChapterLine'

/** All experiences side by side, so the whole chapter reads in one screen. On phones: small photo left, words right. */
export default function Experiences() {
  const root = useRef(null)
  const { experiences, site } = useContent()
  const sec = site.sections.experiences

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // One reveal for the row: the photos open together, left to right.
        gsap.fromTo(
          '[data-reveal]',
          { clipPath: 'inset(100% 0 0 0)' },
          { clipPath: 'inset(0% 0 0 0)', duration: 1.2, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '[data-row]', start: 'top 85%' } },
        )
      })
    },
    { scope: root, dependencies: [experiences.length], revertOnUpdate: true },
  )

  return (
    <section ref={root} id="experiences" aria-labelledby="exp-title" className="relative overflow-hidden bg-shell px-5 pb-20 pt-10 md:px-10 md:pb-28 md:pt-14">
      <div className="mx-auto max-w-[1600px]">
        <ChapterLine of="experiences" title={sec.chapter} className="mb-10 md:mb-14" />
        <h2 id="exp-title" className="display text-5xl text-ink md:text-7xl">
          <Heading h={sec} />
        </h2>

        <ul data-row className={`mt-10 grid gap-x-8 gap-y-8 md:mt-14 md:grid-cols-2 md:gap-y-12 ${experiences.length % 3 === 0 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
          {experiences.map((e) => (
            <li key={e.n} className="grid grid-cols-[6.5rem_1fr] items-start gap-5 lg:block">
              <div data-reveal className="overflow-hidden">
                <img
                  src={img(e.image, 800, 640)}
                  srcSet={srcSet(e.image, [240, 480, 800])}
                  sizes="(min-width:1024px) 24vw, 6.5rem"
                  alt={e.alt}
                  loading="lazy"
                  className="aspect-square w-full object-cover lg:aspect-[5/4]"
                />
              </div>
              <div>
                <h3 className="display text-2xl leading-[1.1]! text-ink lg:mt-5 lg:text-3xl">{e.title}</h3>
                <p className="mt-2 max-w-md text-muted lg:mt-3">{e.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
