import { useState } from 'react'
import { fullDate, showDate, upcomingPrice } from '../lib/estimate'
import { img, srcSet } from '../lib/media'
import { scrollToId } from '../lib/scroll'
import { useContent } from '../lib/store'
import ChapterLine from './ChapterLine'
import { Heading, Lines } from './Rich'

const linesOf = (text) => (text ? text.split('\n') : [])

function Points({ title, items }) {
  if (!items.length) return null
  return (
    <div>
      <h4 className="font-semibold text-ink">{title}</h4>
      <ul className="mt-4 space-y-2.5 text-muted">
        {items.map((x, i) => (
          <li key={i} className="flex gap-3">
            <svg className="mt-1.5 h-3.5 w-3.5 shrink-0 text-brass-deep" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M4 12.5 9.5 18 20 6.5" /></svg>
            {x}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The next dated tour, with everything needed to decide. Any others wait below and open in its place. */
export default function Upcoming() {
  const { upcoming, site } = useContent()
  const sec = site.sections.upcoming
  const w = site.words.upcoming
  const [picked, setPicked] = useState(null)
  const t = upcoming.find((x) => x.id === picked) || upcoming[0] // the picked one may have been removed meanwhile
  const others = upcoming.filter((x) => x !== t)
  const pick = (id) => {
    setPicked(id)
    scrollToId('upcoming-details')
  }
  const facts = [[w.when, fullDate(t.date, t.until)], [w.price, upcomingPrice(t, site.words), true], [w.meeting, t.meeting], [w.seats, t.seats]].filter(([, v]) => v)

  return (
    <section id="upcoming" aria-labelledby="upcoming-title" className="relative bg-shell px-5 pb-24 pt-10 text-ink md:px-10 md:pb-36 md:pt-14">
      <div className="mx-auto max-w-[1600px]">
        <ChapterLine of="upcoming" title={sec.chapter} />
        <div className="grid gap-8 md:grid-cols-12 md:items-end">
          <h2 id="upcoming-title" className="display text-6xl md:col-span-8 md:text-8xl"><Heading h={sec} /></h2>
          <p className="max-w-md text-muted md:col-span-4"><Lines text={sec.intro} /></p>
        </div>

        <article id="upcoming-details" aria-labelledby="upcoming-tour" className="mt-12 grid scroll-mt-24 gap-10 outline-none md:mt-16 lg:grid-cols-12 lg:gap-14">
          <img
            key={t.image}
            src={img(t.image, 1080)}
            srcSet={srcSet(t.image, [640, 1080, 1600])}
            sizes="(min-width:1024px) 55vw, 100vw"
            alt={t.alt}
            loading="lazy"
            className="aspect-[4/5] w-full rounded-sm bg-sand-2 object-cover sm:aspect-[3/2] lg:col-span-7 lg:aspect-auto lg:h-full lg:max-h-[52rem] lg:min-h-[34rem]"
          />
          <div className="lg:col-span-5 lg:self-center" aria-live="polite">
            {t.place && <p className="text-brass-deep">{t.place}</p>}
            <h3 id="upcoming-tour" className="display mt-2 text-5xl md:text-7xl">{t.title}</h3>
            {t.text && <p className="mt-5 max-w-xl whitespace-pre-line text-lg text-muted">{t.text}</p>}
            <dl className="mt-8 border-t border-ink/15">
              {facts.map(([k, v, big]) => (
                <div key={k} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink/15 py-4">
                  <dt className="text-muted">{k}</dt>
                  <dd className={`font-semibold sm:text-right ${big ? 'text-2xl leading-tight text-brass-deep' : ''}`}>{v}</dd>
                </div>
              ))}
            </dl>
            {(t.includes || t.bring) && (
              <div className="mt-8 grid gap-8 sm:grid-cols-2">
                <Points title={w.included} items={linesOf(t.includes)} />
                <Points title={w.bring} items={linesOf(t.bring)} />
              </div>
            )}
            <a href={`/contact?tour=${t.id}#write`} className="mt-10 inline-flex min-h-12 items-center btn btn-main px-7 font-medium">{w.book}</a>
          </div>
        </article>

        {others.length > 0 && (
          <div className="mt-20">
            <h3 className="text-muted">{w.others}</h3>
            <ul className="mt-4 border-t border-ink/15">
              {others.map((x) => (
                <li key={x.id} className="border-b border-ink/15">
                  <button type="button" onClick={() => pick(x.id)} className="group flex w-full items-center gap-5 py-4 text-left md:gap-8">
                    <img src={img(x.image, 240, 160)} alt="" loading="lazy" className="h-16 w-24 shrink-0 rounded-sm object-cover" />
                    <span className="display min-w-0 flex-1 text-3xl transition-colors group-hover:text-teal">{x.title}</span>
                    <span className="shrink-0 text-right text-muted">{showDate(x.date)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
