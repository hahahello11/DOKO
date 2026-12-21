import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion } from 'framer-motion'
import { landscapes, months, img } from '../data/content'
import { useAuth, useContent } from '../lib/store'
import { Heading, Lines } from './Rich'
import { ChapterMark } from './Manifesto'
import { scrollToId } from '../lib/scroll'

const steps = ['Landscape', 'Timing', 'Travellers', 'Details']
const ease = [0.16, 1, 0.3, 1]

function Money({ value }) {
  const ref = useRef(null)
  const prev = useRef(value)
  useEffect(() => {
    const c = animate(prev.current, value, {
      duration: 0.8,
      ease,
      onUpdate: (v) => ref.current && (ref.current.textContent = `$${Math.round(v).toLocaleString()}`),
    })
    prev.current = value
    return () => c.stop()
  }, [value])
  return <span ref={ref}>${value.toLocaleString()}</span>
}

function Chip({ on, onClick, children, ...rest }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-12 rounded-full border px-5 text-sm font-medium transition-colors duration-200 ${
        on ? 'border-ocean bg-ocean text-sand' : 'border-ink/20 bg-shell text-ink hover:border-ocean'
      }`}
      {...rest}
    >
      {children}
    </button>
  )
}

export default function Planner({ preset, clearPreset }) {
  const { journeys, site } = useContent()
  const { paces, comforts } = site.planner
  const sec = site.sections.planner
  const { user } = useAuth()
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [land, setLand] = useState([])
  const [month, setMonth] = useState(null)
  const [days, setDays] = useState(10)
  const [people, setPeople] = useState(2)
  const [pace, setPace] = useState('balanced')
  const [comfort, setComfort] = useState('boutique')
  const [pinned, setPinned] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', notes: '' })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle')
  const [sendError, setSendError] = useState('')
  const [ref, setRef] = useState('')
  const [emailed, setEmailed] = useState(true)
  const [honeypot, setHoneypot] = useState('')
  const headingRef = useRef(null)

  // Signed-in visitors don't retype their details.
  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name, email: f.email || user.email }))
  }, [user])

  // Prefill from "Plan this journey" on a tour page.
  useEffect(() => {
    if (!preset) return
    const j = journeys.find((x) => x.slug === preset)
    if (j) {
      setLand(j.landscape)
      setDays(j.days)
      setMonth(j.months[0])
      setPinned(j.slug)
      setStep(1)
    }
    clearPreset()
  }, [preset, clearPreset])

  const ranked = useMemo(() => {
    return journeys
      .map((j) => {
        let s = j.landscape.filter((l) => land.includes(l)).length * 3
        if (month && j.months.includes(month)) s += 2
        s += Math.max(0, 2 - Math.abs(j.days - days) / 4)
        if (pace === 'gentle' && j.level.startsWith('Easy')) s += 1.5
        if (pace === 'bold' && /Challenging|Moderate/.test(j.level)) s += 1.5
        if (j.slug === pinned) s += 100
        return { j, s }
      })
      .sort((a, b) => b.s - a.s)
  }, [journeys, land, month, days, pace, pinned])

  const top = ranked[0].j
  const factor = comforts.find((c) => c.id === comfort).factor
  const perPerson = Math.round((top.rate * days * factor) / 10) * 10
  const total = perPerson * people

  const validate = (s) => {
    const e = {}
    if (s === 0 && land.length === 0) e.land = 'Choose at least one landscape to continue.'
    if (s === 1 && !month) e.month = 'Pick the month you would like to travel.'
    if (s === 3) {
      if (!form.name.trim()) e.name = 'Please tell us your name.'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email, like you@example.com.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const move = (d) => {
    if (d > 0 && !validate(step)) return
    setErrors({})
    setDir(d)
    setStep((s) => Math.min(3, Math.max(0, s + d)))
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (status === 'sending' || !validate(3)) return
    setStatus('sending')
    setSendError('')
    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          notes: form.notes,
          landscapes: land,
          month,
          days,
          travellers: people,
          pace,
          comfort,
          journey: top.slug,
          website: honeypot,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        if (data.errors) setErrors((prev) => ({ ...prev, ...data.errors }))
        throw new Error(data.message || 'Something went wrong. Please try again.')
      }
      setRef(data.ref || '')
      setEmailed(data.emailed !== false)
      setStatus('sent')
      requestAnimationFrame(() => scrollToId('planner', { offset: -40 }))
    } catch (err) {
      setStatus('idle')
      setSendError(
        err instanceof TypeError
          ? 'We could not reach our server. Check your connection and try again.'
          : err.message,
      )
    }
  }

  const restart = () => {
    setStatus('idle')
    setRef('')
    setStep(0)
    setLand([])
    setMonth(null)
    setPinned(null)
    setForm({ name: user?.name || '', email: user?.email || '', notes: '' })
  }

  return (
    <section id="planner" aria-labelledby="planner-title" className="relative bg-sand px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto max-w-[1600px]">
        <ChapterMark n="08" title={sec.chapter} />
        <h2 id="planner-title" className="display mt-6 max-w-4xl text-6xl text-ink md:text-8xl">
          <Heading h={sec} accentClass="text-teal" />
        </h2>

        <div className="mt-16 grid gap-10 lg:grid-cols-12">
          {/* Form */}
          <div className="lg:col-span-7">
            {status === 'sent' ? (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="border-t border-ink/15 pt-10" role="status">
                <p className="eyebrow text-teal">Request received</p>
                <p className="display mt-4 text-5xl text-ink md:text-6xl">Thank you, {form.name.split(' ')[0]}.</p>
                <p className="mt-5 max-w-lg text-muted">
                  A trip designer who has walked {top.place} will email <strong className="text-ink">{form.email}</strong> within one working day with a first draft of {top.title.toLowerCase()} for {people} {people === 1 ? 'traveller' : 'travellers'} in {month}.{' '}
                  {emailed ? <>We&rsquo;ve also emailed you a copy</> : <>Your reference is</>}
                  {ref ? (emailed ? ` (reference ${ref}).` : ` ${ref}.`) : '.'}
                </p>
                {user && (
                  <p className="mt-3 text-muted">
                    You can follow its progress in{' '}
                    <a href="#/account" className="link-underline font-semibold text-teal">My trips</a>.
                  </p>
                )}
                <button onClick={restart} className="mt-8 min-h-12 rounded-full border border-ink/25 px-6 font-semibold text-ink transition-colors hover:border-ocean hover:bg-ocean hover:text-sand">
                  Plan another journey
                </button>
              </motion.div>
            ) : (
              <form onSubmit={submit} noValidate>
                <ol className="mb-10 grid grid-cols-4 gap-2" aria-label="Planner progress">
                  {steps.map((s, i) => (
                    <li key={s} aria-current={i === step ? 'step' : undefined}>
                      <span className={`block h-0.5 transition-colors duration-500 ${i <= step ? 'bg-ocean' : 'bg-ink/15'}`} />
                      <span className={`eyebrow mt-3 block text-[0.65rem] ${i === step ? 'text-ink' : 'text-muted'}`}>
                        {i + 1}. {s}
                      </span>
                    </li>
                  ))}
                </ol>

                <div className="relative min-h-[24rem]">
                  <AnimatePresence mode="wait" custom={dir}>
                    <motion.fieldset
                      key={step}
                      custom={dir}
                      initial={{ opacity: 0, x: 40 * dir }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -40 * dir }}
                      transition={{ duration: 0.45, ease }}
                    >
                      <legend ref={headingRef} tabIndex={-1} className="display text-4xl text-ink outline-none md:text-5xl">
                        {['What calls to you?', 'When, and for how long?', 'Who is coming along?', 'Where can we reach you?'][step]}
                      </legend>

                      {step === 0 && (
                        <div className="mt-8">
                          <p id="land-hint" className="text-muted">Choose as many as you like.</p>
                          <div className="mt-5 flex flex-wrap gap-3" role="group" aria-describedby="land-hint land-err">
                            {landscapes.map((l) => (
                              <Chip
                                key={l.id}
                                on={land.includes(l.id)}
                                aria-pressed={land.includes(l.id)}
                                onClick={() => setLand((v) => (v.includes(l.id) ? v.filter((x) => x !== l.id) : [...v, l.id]))}
                              >
                                {l.label}
                              </Chip>
                            ))}
                          </div>
                          {errors.land && <p id="land-err" role="alert" className="mt-4 text-sm font-medium text-[#9b2c1c]">{errors.land}</p>}
                        </div>
                      )}

                      {step === 1 && (
                        <div className="mt-8 space-y-10">
                          <div>
                            <p className="font-medium text-ink" id="month-label">Month of travel</p>
                            <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6" role="group" aria-labelledby="month-label" aria-describedby="month-err">
                              {months.map((m) => (
                                <Chip key={m} on={month === m} aria-pressed={month === m} onClick={() => setMonth(m)}>
                                  {m}
                                </Chip>
                              ))}
                            </div>
                            {errors.month && <p id="month-err" role="alert" className="mt-4 text-sm font-medium text-[#9b2c1c]">{errors.month}</p>}
                          </div>
                          <div>
                            <div className="flex items-baseline justify-between">
                              <label htmlFor="days" className="font-medium text-ink">Length of journey</label>
                              <span className="display text-4xl text-ocean tabular-nums">{days} days</span>
                            </div>
                            <input
                              id="days"
                              type="range"
                              min={5}
                              max={21}
                              value={days}
                              onChange={(e) => setDays(Number(e.target.value))}
                              className="mt-4 h-11 w-full cursor-pointer accent-[#0b3a3a]"
                            />
                            <div className="flex justify-between text-xs text-muted"><span>5 days</span><span>21 days</span></div>
                          </div>
                        </div>
                      )}

                      {step === 2 && (
                        <div className="mt-8 space-y-10">
                          <div className="flex items-center justify-between border-b border-ink/15 pb-8">
                            <p className="font-medium text-ink" id="people-label">Travellers</p>
                            <div className="flex items-center gap-4" role="group" aria-labelledby="people-label">
                              <button type="button" onClick={() => setPeople((p) => Math.max(1, p - 1))} aria-label="Fewer travellers" className="h-12 w-12 rounded-full border border-ink/25 text-xl transition-colors hover:bg-ocean hover:text-sand">−</button>
                              <output aria-live="polite" className="display w-10 text-center text-5xl tabular-nums text-ocean">{people}</output>
                              <button type="button" onClick={() => setPeople((p) => Math.min(12, p + 1))} aria-label="More travellers" className="h-12 w-12 rounded-full border border-ink/25 text-xl transition-colors hover:bg-ocean hover:text-sand">+</button>
                            </div>
                          </div>
                          {[
                            ['Pace', paces, pace, setPace],
                            ['Comfort', comforts, comfort, setComfort],
                          ].map(([label, opts, val, set]) => (
                            <div key={label}>
                              <p className="font-medium text-ink" id={`${label}-label`}>{label}</p>
                              <div className="mt-4 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-labelledby={`${label}-label`}>
                                {opts.map((o) => (
                                  <button
                                    key={o.id}
                                    type="button"
                                    role="radio"
                                    aria-checked={val === o.id}
                                    onClick={() => set(o.id)}
                                    className={`rounded-sm border p-4 text-left transition-colors duration-200 ${
                                      val === o.id ? 'border-ocean bg-ocean text-sand' : 'border-ink/20 bg-shell text-ink hover:border-ocean'
                                    }`}
                                  >
                                    <span className="block font-semibold">{o.label}</span>
                                    <span className={`block text-sm ${val === o.id ? 'text-sand/80' : 'text-muted'}`}>{o.hint}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {step === 3 && (
                        <div className="mt-8 grid gap-6 sm:grid-cols-2">
                          {[
                            ['name', 'Full name', 'text', 'name'],
                            ['email', 'Email', 'email', 'email'],
                          ].map(([k, label, type, ac]) => (
                            <div key={k}>
                              <label htmlFor={k} className="block font-medium text-ink">{label}</label>
                              <input
                                id={k}
                                type={type}
                                autoComplete={ac}
                                value={form[k]}
                                onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))}
                                aria-invalid={!!errors[k]}
                                aria-describedby={errors[k] ? `${k}-err` : undefined}
                                className={`mt-2 min-h-12 w-full border-b-2 bg-transparent py-2 text-lg text-ink outline-none transition-colors focus:border-ocean ${errors[k] ? 'border-[#9b2c1c]' : 'border-ink/25'}`}
                              />
                              {errors[k] && <p id={`${k}-err`} role="alert" className="mt-2 text-sm font-medium text-[#9b2c1c]">{errors[k]}</p>}
                            </div>
                          ))}
                          <div className="sm:col-span-2">
                            <label htmlFor="notes" className="block font-medium text-ink">Anything we should know? <span className="font-normal text-muted">(optional)</span></label>
                            <textarea
                              id="notes"
                              rows={3}
                              value={form.notes}
                              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                              placeholder="A birthday on the trail, dietary needs, a dream you've had since childhood…"
                              className="mt-2 w-full resize-none border-b-2 border-ink/25 bg-transparent py-2 text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ocean"
                            />
                          </div>
                        </div>
                      )}
                    </motion.fieldset>
                  </AnimatePresence>
                </div>

                {/* Honeypot: hidden from people and assistive tech, catches bots */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label htmlFor="website">Website</label>
                  <input id="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                </div>

                {sendError && step === 3 && (
                  <p role="alert" className="mt-6 rounded-sm border border-[#9b2c1c]/30 bg-[#9b2c1c]/5 px-4 py-3 text-sm font-medium text-[#9b2c1c]">
                    {sendError}
                  </p>
                )}

                <div className="mt-10 flex items-center justify-between gap-4 border-t border-ink/15 pt-8">
                  <button
                    type="button"
                    onClick={() => move(-1)}
                    disabled={step === 0}
                    className="min-h-12 rounded-full px-5 font-semibold text-ink transition-opacity hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    Back
                  </button>
                  {step < 3 ? (
                    <button type="button" onClick={() => move(1)} className="group flex min-h-12 items-center gap-3 rounded-full bg-ocean px-7 font-semibold text-sand transition-colors duration-200 hover:bg-teal">
                      Continue
                      <svg className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={status === 'sending'}
                      className="flex min-h-12 items-center gap-3 rounded-full bg-sun px-7 font-semibold text-deep transition-colors duration-200 hover:bg-ocean hover:text-sand disabled:cursor-wait disabled:opacity-70"
                    >
                      {status === 'sending' && <span className="h-4 w-4 animate-spin rounded-full border-2 border-deep/30 border-t-deep" aria-hidden="true" />}
                      {status === 'sending' ? 'Sending…' : 'Request my itinerary'}
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* Live summary */}
          <aside aria-label="Your journey summary" className="lg:col-span-5">
            <div className="grain relative overflow-hidden rounded-sm bg-deep text-sand lg:sticky lg:top-24">
              <div className="relative h-56 overflow-hidden md:h-64">
                <AnimatePresence initial={false}>
                  <motion.img
                    key={top.slug}
                    src={img(top.image, 900, 600)}
                    alt={top.alt}
                    initial={{ opacity: 0, scale: 1.08 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.9, ease }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </AnimatePresence>
                <div className="absolute inset-0 bg-gradient-to-t from-deep via-transparent to-deep/50" />
                <p className="eyebrow absolute left-6 top-5 text-sand">Best match</p>
              </div>
              <div className="p-6 md:p-8" aria-live="polite">
                <p className="eyebrow text-sea">{top.place}, {top.region}</p>
                <p className="display mt-2 text-4xl">{top.title}</p>
                <dl className="mt-6 grid grid-cols-3 gap-4 border-y border-sand/15 py-5 text-sm">
                  <div><dt className="text-sand/70">When</dt><dd className="mt-1 font-semibold">{month || '—'}</dd></div>
                  <div><dt className="text-sand/70">Length</dt><dd className="mt-1 font-semibold">{days} days</dd></div>
                  <div><dt className="text-sand/70">Travellers</dt><dd className="mt-1 font-semibold">{people}</dd></div>
                </dl>
                <div className="mt-6 flex items-end justify-between">
                  <div>
                    <p className="text-sm text-sand/70">Estimated, per person</p>
                    <p className="display text-5xl text-sun"><Money value={perPerson} /></p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-sand/70">Total</p>
                    <p className="text-xl font-semibold"><Money value={total} /></p>
                  </div>
                </div>
                <p className="mt-6 text-sm text-sand/70">Also worth a look:</p>
                <ul className="mt-2 space-y-1">
                  {ranked.slice(1, 3).map(({ j }) => (
                    <li key={j.slug}>
                      <a href={`#/journey/${j.slug}`} className="link-underline text-sand/90 hover:text-sun">
                        {j.title} · {j.region}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
