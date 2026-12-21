import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { img } from '../data/content'
import { useContent } from '../lib/store'


/** Chapter label above a section heading: "Ch. 03 —— The Atlas". */
export function ChapterMark({ n, title, light = false }) {
  return (
    <p className={`eyebrow flex items-center gap-3 ${light ? 'text-sea' : 'text-teal'}`}>
      <span className="tabular-nums">Ch. {n}</span>
      <span className={`inline-block h-px w-10 ${light ? 'bg-sea/60' : 'bg-teal/50'}`} />
      <span>{title}</span>
    </p>
  )
}

export default function Manifesto() {
  const root = useRef(null)
  const m = useContent().site.manifesto
  const text = m.text

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-word]',
          { opacity: 0.14 },
          {
            opacity: 1,
            stagger: 0.05,
            ease: 'none',
            scrollTrigger: { trigger: '[data-manifesto]', start: 'top 80%', end: 'bottom 45%', scrub: true },
          },
        )
        gsap.utils.toArray('[data-float]').forEach((el) => {
          gsap.fromTo(
            el,
            { yPercent: Number(el.dataset.float) },
            { yPercent: -Number(el.dataset.float), ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } },
          )
        })
      })
    },
    { scope: root, dependencies: [text], revertOnUpdate: true },
  )

  return (
    <section ref={root} aria-labelledby="manifesto-title" className="relative overflow-hidden bg-sand px-5 py-28 md:px-10 md:py-44">
      <div className="mx-auto max-w-[1600px]">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-3">
            <ChapterMark n="01½" title={m.chapter} />
            <h2 id="manifesto-title" className="sr-only">Our approach to travel</h2>
          </div>
          <p data-manifesto className="display text-[2.4rem] leading-[1.05] text-ink md:col-span-9 md:text-[4.6vw]">
            {text.split(' ').map((w, i) => (
              <span key={i} data-word className="inline-block pr-[0.25em]">
                {w}
              </span>
            ))}
          </p>
        </div>

        <div className="mt-20 grid grid-cols-12 items-end gap-4 md:mt-32">
          <figure data-float="18" className="col-span-5 md:col-span-3 md:col-start-2">
            <img src={img(m.image1, 700)} alt={m.alt1} loading="lazy" className="aspect-[3/4] w-full rounded-sm object-cover" />
          </figure>
          <figure data-float="-10" className="col-span-7 md:col-span-4">
            <img src={img(m.image2, 900)} alt={m.alt2} loading="lazy" className="aspect-[4/5] w-full rounded-sm object-cover" />
            {m.caption2 && <figcaption className="mt-3 text-sm text-muted">{m.caption2}</figcaption>}
          </figure>
          <div data-float="30" className="col-span-12 md:col-span-3 md:col-start-10">
            <dl className="grid grid-cols-3 gap-4 border-t border-ink/15 pt-6 md:grid-cols-1">
              {m.stats.map(({ value: v, label: l }) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="display text-5xl text-ocean md:text-6xl">{v}</dd>
                  <dd className="text-sm text-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  )
}
