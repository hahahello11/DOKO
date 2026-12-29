import { useMemo } from 'react'
import { lengthOf, priceOf } from '../lib/estimate'
import { img, srcSet } from '../lib/media'
import { navigate } from '../lib/nav'
import { useContent } from '../lib/store'
import { HeartButton } from './Account'
import PageHeader from './PageHeader'
import { Heading } from './Rich'

// Without an exchange rate some tours have only a shekel price: a rough rate is enough to put them in order.
const cost = (j) => j.price || (j.priceIls ? j.priceIls / 3.5 : Infinity)
const SORTS = {
  name: { label: 'byName', by: (a, b) => a.place.localeCompare(b.place) },
  price: { label: 'byPrice', by: (a, b) => cost(a) - cost(b) || 0 },
  short: { label: 'byShort', by: (a, b) => (a.days || Infinity) - (b.days || Infinity) || 0 },
  long: { label: 'byLong', by: (a, b) => (b.days || 0) - (a.days || 0) },
}
const selectCls = 'mt-2 min-h-12 w-full border border-ink/25 bg-shell px-5 text-ink outline-none transition-colors hover:border-ocean focus-visible:border-ocean'

/** Every live journey. Filters live in the address (/tours?country=Nepal&activity=trekking) so they can be shared. */
export default function Tours({ params, onOpen }) {
  const { journeys, site } = useContent()
  const page = site.pages.tours
  const { activities } = site.lists
  const { tours: w, buttons, menu } = site.words
  const activity = activities.find((a) => a.id === params.get('activity'))?.id || ''
  const country = params.get('country') || ''
  const sort = Object.hasOwn(SORTS, params.get('sort') || '') ? params.get('sort') : 'name'

  const countries = useMemo(() => [...new Set(journeys.map((j) => j.region))].sort((a, b) => a.localeCompare(b)), [journeys])
  const inCountry = journeys.filter((j) => !country || j.region === country)
  const has = (j, id) => (j.activities || []).includes(id)
  const shown = inCountry.filter((j) => !activity || has(j, activity)).sort(SORTS[sort].by)

  const set = (k, v) => {
    const next = new URLSearchParams(params)
    v ? next.set(k, v) : next.delete(k)
    // replace: filtering shouldn't fill up the Back button's history
    navigate(`/tours${next.size ? `?${next}` : ''}`, { replace: true })
  }

  return (
    <main id="main" tabIndex={-1} className="bg-sand outline-none">
      <PageHeader eyebrow={menu.allTours} title={<Heading h={page} count={journeys.length} />} intro={page.intro} />

      <section aria-label="Tours" className="px-5 py-14 md:px-10 md:py-20">
        <div className="mx-auto max-w-[1600px]">
          <div className="grid gap-6 lg:grid-cols-[1fr_15rem_15rem] lg:items-end">
            <div role="group" aria-label="Filter by activity" className="order-last flex flex-wrap gap-2 lg:order-first">
              {[{ id: '', label: w.everything }, ...activities].map((a) => {
                const on = activity === a.id
                const n = a.id ? inCountry.filter((j) => has(j, a.id)).length : inCountry.length
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={on}
                    disabled={!n && !on}
                    onClick={() => set('activity', a.id)}
                    className={`min-h-11 rounded-full border px-4 text-sm transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${on ? 'border-ocean bg-ocean text-sand' : 'border-ink/20 text-ink enabled:hover:border-ocean'}`}
                  >
                    {a.label} <span className="tabular-nums opacity-70">{n}</span>
                  </button>
                )
              })}
            </div>
            <label className="text-sm font-semibold text-ink">
              {w.country}
              <select value={country} onChange={(e) => set('country', e.target.value)} className={selectCls}>
                <option value="">{w.allCountries}</option>
                {country && !countries.includes(country) && <option value={country}>{country}</option>}
                {countries.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-ink">
              {w.sort}
              <select value={sort} onChange={(e) => set('sort', e.target.value === 'name' ? '' : e.target.value)} className={selectCls}>
                {Object.entries(SORTS).map(([id, s]) => <option key={id} value={id}>{w[s.label]}</option>)}
              </select>
            </label>
          </div>

          <p role="status" className="mt-10 border-t border-ink/15 pt-5 text-muted">
            {shown.length} {shown.length === 1 ? 'tour' : 'tours'}
            {(country || activity) && (
              <button type="button" onClick={() => navigate('/tours', { replace: true })} className="ml-4 min-h-6 font-semibold text-teal underline underline-offset-4 hover:text-ocean">{buttons.clear}</button>
            )}
          </p>

          {shown.length === 0 ? (
            <div className="py-16">
              <h2 className="display text-4xl text-ink">{w.none}</h2>
              <p className="mt-4 max-w-md text-muted">{w.noneText}</p>
              <a href="/contact" className="mt-8 inline-flex min-h-12 items-center btn btn-main px-6 font-medium">{buttons.ask}</a>
            </div>
          ) : (
            <ul className="mt-8 grid gap-x-6 gap-y-14 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((j, i) => (
                <li key={j.slug} className="relative">
                  <a
                    href={`/tours/${j.slug}`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey) return
                      e.preventDefault()
                      onOpen(j.slug)
                    }}
                    className="group block"
                  >
                    <div className="overflow-hidden rounded-sm bg-sand-2">
                      <img
                        src={img(j.image, 800, 600)}
                        srcSet={srcSet(j.image, [480, 800, 1200])}
                        sizes="(min-width:1280px) 32vw, (min-width:640px) 48vw, 94vw"
                        alt={j.alt}
                        loading={i < 3 ? 'eager' : 'lazy'}
                        className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
                      />
                    </div>
                    <p className="eyebrow mt-5 text-teal">{j.place === j.region ? j.region : `${j.place}, ${j.region}`}</p>
                    <h2 className="display mt-2 pr-12 text-3xl text-ink transition-colors group-hover:text-teal md:text-4xl">{j.title}</h2>
                    <p className="mt-2 text-muted">{j.kicker}</p>
                    <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink">
                      {lengthOf(j, w) && <span>{lengthOf(j, w)}</span>}
                      {j.level && <span>{j.level}</span>}
                      <span className="inline-block font-semibold first-letter:uppercase">{priceOf(j, w)}</span>
                    </p>
                  </a>
                  <div className="absolute right-3 top-3 rounded-full bg-sand/90"><HeartButton slug={j.slug} /></div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  )
}
