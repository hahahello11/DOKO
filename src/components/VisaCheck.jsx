// The visa checker: passport, destination and reason in, one clear answer out. Used on the home page and the Visas page.
import { useId, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { showDate } from '../lib/estimate'
import { useContent } from '../lib/store'
import { findRule, isSame, unique } from '../lib/visa'

const OTHER = '' // "Another country"

/** The visitor's choice. `start` may come from a link, so only known countries are accepted. */
export function useVisaTrip(start = {}) {
  const { visa, lists } = useContent().site
  const known = (list, value) => (value === OTHER ? OTHER : list.find((x) => isSame(x, value ?? '\n')))
  const passports = useMemo(() => unique(visa.rules.map((r) => r.from)), [visa.rules])
  const places = useMemo(() => unique(visa.rules.map((r) => r.to)), [visa.rules])
  const goingTo = (from) => unique(visa.rules.filter((r) => isSame(r.from, from)).map((r) => r.to))

  const [trip, setTrip] = useState(() => {
    const from = known(passports, start.from) ?? known(passports, visa.from) ?? passports[0] ?? OTHER
    const to = known(places, start.to) ?? (start.from ? goingTo(from)[0] : known(places, visa.to)) ?? OTHER
    return { from, to, purpose: lists.purposes.find((p) => p.id === start.purpose)?.id || lists.purposes[0].id }
  })
  const set = (k, v) =>
    setTrip((t) => {
      const next = { ...t, [k]: v }
      // A new passport keeps the destination where that still makes sense.
      if (k === 'from' && v !== OTHER && (isSame(v, next.to) || !findRule(visa.rules, next))) next.to = goingTo(v)[0] ?? OTHER
      return next
    })
  return { trip, set, passports, places: places.filter((p) => !isSame(p, trip.from)), often: goingTo(trip.from).slice(0, 6) }
}

function Pick({ label, value, onChange, children }) {
  const id = useId()
  return (
    <div className="border-b border-ink/20 py-4 transition-colors focus-within:border-ocean">
      <label htmlFor={id} className="block text-sm text-muted">{label}</label>
      <div className="relative">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="display w-full cursor-pointer appearance-none text-ellipsis bg-transparent py-1 pr-10 text-4xl leading-tight text-ink md:text-5xl [&>option]:font-sans [&>option]:text-base">
          {children}
        </select>
        <svg className="pointer-events-none absolute right-1 top-1/2 h-5 w-5 -translate-y-1/2 text-brass-deep" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </div>
    </div>
  )
}

export default function VisaCheck({ state, action, headingLevel: H = 'h3' }) {
  const { visa, words, lists } = useContent().site
  const w = words.visa
  const { trip, set, passports, places, often } = state
  const rule = findRule(visa.rules, trip)
  const sure = rule?.confirmed ? rule : null
  const papers = (sure?.papers || visa.papers).split('\n').map((x) => x.trim()).filter(Boolean)
  const facts = sure ? [[w.stay, sure.stay], [w.time, sure.time], [w.fee, sure.fee]].filter(([, v]) => v) : []

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      <div className="lg:col-span-6">
        <div className="border-t border-ink/20">
          <Pick label={w.passport} value={trip.from} onChange={(v) => set('from', v)}>
            {passports.map((p) => <option key={p}>{p}</option>)}
            <option value={OTHER}>{w.other}</option>
          </Pick>
          <Pick label={w.to} value={trip.to} onChange={(v) => set('to', v)}>
            {places.map((p) => <option key={p}>{p}</option>)}
            <option value={OTHER}>{w.other}</option>
          </Pick>
          <Pick label={w.purpose} value={trip.purpose} onChange={(v) => set('purpose', v)}>
            {lists.purposes.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </Pick>
        </div>
        {often.length > 1 && (
          <div role="group" aria-label={w.often} className="mt-7">
            <p className="text-sm text-muted">{w.often}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {often.map((p) => (
                <button key={p} type="button" aria-pressed={p === trip.to} onClick={() => set('to', p)} className={`min-h-11 rounded-full border px-4 text-sm transition-colors duration-200 ${p === trip.to ? 'border-ocean bg-ocean text-sand' : 'border-ink/20 text-ink hover:border-ocean'}`}>
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grain relative flex flex-col overflow-hidden rounded-sm bg-deep p-6 text-sand md:p-10 lg:col-span-6 lg:min-h-[34rem]">
        {/* The trip as a line: it is drawn again each time a country changes. */}
        <div className="flex items-center gap-4 text-sm">
          <span>{trip.from || w.other}</span>
          <svg className="h-3 min-w-8 flex-1 text-brass" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
            <motion.path key={`${trip.from}|${trip.to}`} d="M0 6H200" fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
          </svg>
          <span className="text-right">{trip.to || w.other}</span>
        </div>

        <div aria-live="polite" className="flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={`${trip.from}|${trip.to}|${trip.purpose}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
              <H className="display mt-8 text-5xl text-brass md:text-6xl">{sure ? w[sure.kind] : w.ask}</H>
              {(!sure || sure.note) && <p className="mt-4 max-w-lg text-sand/80">{sure ? sure.note : w.askText}</p>}
              {facts.length > 0 && (
                <dl className="mt-7 grid gap-x-8 gap-y-4 border-t border-sand/15 pt-5 sm:grid-cols-3">
                  {facts.map(([k, v]) => <div key={k}><dt className="text-sm text-sand/70">{k}</dt><dd className="mt-1 font-semibold">{v}</dd></div>)}
                </dl>
              )}
              {papers.length > 0 && (
                <div className="mt-7 border-t border-sand/15 pt-5">
                  <p className="text-sm text-sand/70">{sure?.papers ? w.papers : w.common}</p>
                  <ol className="mt-3 space-y-2">
                    {papers.map((p, i) => <li key={i} className="flex gap-4"><span className="display w-5 shrink-0 text-xl leading-6 text-brass" aria-hidden="true">{i + 1}</span>{p}</li>)}
                  </ol>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-9">
          {action}
          <p className="mt-5 text-sm text-sand/70">{sure?.checked && `${w.checked.replaceAll('{date}', showDate(sure.checked))}. `}{w.note}</p>
        </div>
      </div>
    </div>
  )
}
