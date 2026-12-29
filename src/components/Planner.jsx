import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion } from 'framer-motion'
import { months } from '../data/options'
import { dayRange, lengthOf, moneyOf, monthOf, priceOf, pricePerPerson, showDate, times } from '../lib/estimate'
import { img } from '../lib/media'
import { useAuth, useContent } from '../lib/store'
import { Heading } from './Rich'
import ChapterLine from './ChapterLine'
import { Arrow } from './Controls'
import SendWay, { OpenWhatsApp } from './SendWay'
import { scrollToId } from '../lib/scroll'

// Which step each answer is on, so a problem can be shown where it is fixed.
const STEP_OF = { landscapes: 0, land: 0, month: 1, days: 1, departure: 1, journey: 1, travellers: 2, pace: 2, comfort: 2, name: 3, email: 3 }
const LAST = 3
const FEW = 5 // destinations listed before "Show all"
const ease = [0.16, 1, 0.3, 1]

function Money({ value, sign }) {
  const ref = useRef(null)
  const prev = useRef(value)
  useEffect(() => {
    const c = animate(prev.current, value, {
      duration: 0.8,
      ease,
      onUpdate: (v) => ref.current && (ref.current.textContent = `${sign}${Math.round(v).toLocaleString('en-US')}`),
    })
    prev.current = value
    return () => c.stop()
  }, [value, sign])
  return <span ref={ref}>{sign}{value.toLocaleString('en-US')}</span>
}

/** Dollars and shekels, one under the other; the second a little smaller. */
function Amounts({ usd, ils, small = '' }) {
  return [['$', usd], ['₪', ils]].filter(([, v]) => v).map(([sign, value], i) => (
    <span key={sign} className={`block ${i ? small : ''}`}><Money value={value} sign={sign} /></span>
  ))
}

const errorCls = 'mt-4 text-sm font-medium text-[#9b2c1c]'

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
  const { landscapes } = site.lists
  const w = site.words.planner
  const { buttons } = site.words
  const steps = [w.step1, w.step2, w.step3, w.step4]
  const sec = site.sections.planner
  const { user } = useAuth()
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [land, setLand] = useState([])
  const [month, setMonth] = useState(null)
  const [length, setDays] = useState(null) // null until the visitor moves the slider
  const [party, setPeople] = useState(2)
  const [pace, setPace] = useState('balanced')
  const [comfort, setComfort] = useState('boutique')
  const [pinned, setPinned] = useState(null)
  const [allPlaces, setAllPlaces] = useState(false)
  const [chosenDate, setChosenDate] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', notes: '' })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle')
  const [sendError, setSendError] = useState('')
  const [ref, setRef] = useState('')
  const [channel, setChannel] = useState('')
  const [whatsapp, setWhatsapp] = useState('') // the link for the last step, when that way was chosen
  const [emailed, setEmailed] = useState(true)
  const [honeypot, setHoneypot] = useState('')
  const headingRef = useRef(null)
  // Once the message is on the page, go to it. From the top of the section, short screens cut it off.
  useEffect(() => {
    if (status === 'sent') scrollToId('planner-sent')
  }, [status])

  // Signed-in visitors don't retype their details.
  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name, email: f.email || user.email }))
  }, [user])

  // Prefill from "Plan this journey" on a tour page.
  useEffect(() => {
    if (!preset) return
    const j = journeys.find((x) => x.slug === preset.slug)
    if (j) {
      setLand(j.landscape)
      setDays(null)
      setMonth(preset.departure ? monthOf(preset.departure) : j.months[0])
      setChosenDate(preset.departure)
      setStatus('idle')
      setErrors({})
      setSendError('')
      setPinned(j.slug)
      setStep(1)
    }
    clearPreset()
  }, [preset, clearPreset, journeys])

  // The tour shown sets how short or long the trip can be. A chosen
  // departure also fixes the length, the price and how many places are left.
  const own = journeys.find((j) => j.slug === pinned) || null
  const departure = own?.departures?.find((d) => d.date === chosenDate && d.status !== 'soldout') || null
  const most = Math.min(12, departure?.seats || 12)
  const people = Math.min(party, most)

  const ranked = useMemo(() => {
    return journeys
      .map((j) => {
        let s = j.landscape.filter((l) => land.includes(l)).length * 3
        if (month && j.months.includes(month)) s += 2
        if (length !== null && j.days) s += Math.max(0, 2 - Math.abs(j.days - length) / 4)
        if (pace === 'gentle' && j.level.startsWith('Easy')) s += 1.5
        if (pace === 'bold' && /Challenging|Moderate/.test(j.level)) s += 1.5
        return { j, s, fits: j.landscape.some((l) => land.includes(l)) }
      })
      .sort((a, b) => b.s - a.s) // equal ones keep the admin's order
  }, [journeys, land, month, length, pace])

  const top = own || ranked[0].j
  const [shortest, longest] = dayRange(top)
  const days = departure ? own.days : Math.min(longest, Math.max(shortest, length ?? top.days ?? 10))
  // The destination list: the best few, or all. A chosen one never drops out of sight.
  const listed = allPlaces ? ranked : ranked.filter(({ j }, i) => i < FEW || j === own)
  const choose = (j) => {
    setPinned(j === own ? null : j.slug)
    setChosenDate(null)
    setErrors({})
  }
  const { factor } = comforts.find((c) => c.id === comfort)
  const perPerson = pricePerPerson({ journey: top, days, factor, departure })
  const when = departure ? showDate(departure.date) : month
  const total = perPerson && times(perPerson, people)

  const validate = (s) => {
    const e = {}
    if (s === 0 && !land.length && !own) e.land = 'Choose a landscape or a destination to continue.'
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
    setSendError('')
    setDir(d)
    setStep((s) => Math.min(LAST, Math.max(0, s + d)))
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (step < LAST || status === 'sending' || !validate(LAST)) return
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
          landscapes: land.length ? land : top.landscape,
          month,
          days,
          travellers: people,
          pace,
          comfort,
          journey: top.slug,
          departure: departure?.date,
          channel,
          website: honeypot,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        if (data.errors) {
          setErrors(data.errors)
          // Go back to the first step that needs attention.
          const at = Math.min(LAST, ...Object.keys(data.errors).map((k) => STEP_OF[k] ?? LAST))
          setDir(-1)
          setStep(at)
        }
        throw new Error(data.message || 'Something went wrong. Please try again.')
      }
      setRef(data.ref || '')
      setWhatsapp(data.whatsapp || '')
      setEmailed(data.emailed !== false)
      setStatus('sent')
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
    setDays(null)
    setAllPlaces(false)
    setChosenDate(null)
    setForm({ name: user?.name || '', email: user?.email || '', notes: '' })
  }

  return (
    <section id="planner" aria-labelledby="planner-title" className="relative bg-sand px-5 pb-28 pt-10 md:px-10 md:pb-48 md:pt-14">
      <div className="mx-auto max-w-[1600px]">
        <ChapterLine of="planner" title={sec.chapter} />
        <h2 id="planner-title" className="display max-w-4xl text-6xl text-ink md:text-8xl">
          <Heading h={sec} />
        </h2>

        <div className="mt-16 grid gap-10 lg:grid-cols-12">
          {/* Form */}
          <div className="lg:col-span-7">
            {status === 'sent' ? (
              <motion.div id="planner-sent" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="scroll-mt-20 border-t border-ink/15 pt-10 outline-none md:scroll-mt-28" role="status">
                <p className="eyebrow text-teal">{w.received}</p>
                <p className="display mt-4 text-5xl text-ink md:text-6xl">{w.thanks.replaceAll('{name}', form.name.trim().split(/\s+/)[0])}</p>
                <p className="mt-5 max-w-lg text-muted">
                  {whatsapp ? site.words.whatsapp.last : w.reply.replaceAll('{place}', top.place)} {emailed && w.confirmation}
                </p>
                {whatsapp && <OpenWhatsApp href={whatsapp} />}
                <p className="mt-3 font-medium text-ink">{top.title} · {when} · {people} {people === 1 ? 'traveller' : 'travellers'}</p>
                {ref && <p className="mt-3 text-ink">{w.reference.replaceAll('{ref}', ref)}</p>}
                {user && (
                  <p className="mt-3 text-muted">
                    You can follow its progress in{' '}
                    <a href="/account" className="link-underline font-semibold text-teal">{site.words.menu.myTrips}</a>.
                  </p>
                )}
                <button onClick={restart} className="mt-8 min-h-12 btn border border-ink/25 px-6 font-medium text-ink hover:border-ocean hover:bg-ocean hover:text-sand">
                  {buttons.another}
                </button>
              </motion.div>
            ) : (
              <form onSubmit={submit} noValidate>
                <ol className="mb-10 grid grid-cols-4 gap-2" aria-label="Planner progress">
                  {steps.map((s, i) => (
                    <li key={i} aria-current={i === step ? 'step' : undefined}>
                      <span className={`block h-0.5 transition-colors duration-500 ${i <= step ? 'bg-ocean' : 'bg-ink/15'}`} />
                      <span className={`eyebrow mt-3 block text-[0.8rem] sm:text-[0.95rem] ${i === step ? 'text-ink' : 'text-muted'}`}>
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
                        {[w.ask1, w.ask2, w.ask3, w.ask4][step]}
                      </legend>

                      {step === 0 && (
                        <div className="mt-8">
                          <p id="land-hint" className="text-muted">{w.many}</p>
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
                          {(errors.land || errors.landscapes) && <p id="land-err" role="alert" className={errorCls}>{errors.land || errors.landscapes}</p>}

                          <p id="places-hint" className="mt-10 text-muted">{w.places}</p>
                          <ul aria-labelledby="places-hint" className="mt-4 border-t border-ink/15">
                            {listed.map(({ j, fits }, i) => {
                              const on = j === own
                              return (
                                <li key={j.slug} className="border-b border-ink/15">
                                  <button type="button" aria-pressed={on} onClick={() => choose(j)} className={`group flex w-full items-center gap-4 py-3 pr-2 text-left transition-colors duration-200 ${on ? 'bg-shell' : 'hover:bg-shell/70'}`}>
                                    <img loading="lazy" src={img(j.image, 240, 180)} alt="" className="h-16 w-20 shrink-0 rounded-sm object-cover" />
                                    <span className="min-w-0 flex-1">
                                      <span className="flex flex-wrap items-baseline gap-x-3">
                                        <span className="display text-2xl leading-tight text-ink">{j.place}</span>
                                        {fits && i < 3 && <span className="text-sm font-semibold text-brass-deep">{w.recommended}</span>}
                                      </span>
                                      <span className="block text-sm text-muted">{j.region} · {[lengthOf(j, site.words.tours), priceOf(j, site.words.tours)].filter(Boolean).join(', ')}</span>
                                    </span>
                                    <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${on ? 'border-ocean bg-ocean text-sand' : 'border-ink/30 group-hover:border-ocean'}`}>
                                      {on && <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                                    </span>
                                  </button>
                                </li>
                              )
                            })}
                          </ul>
                          {ranked.length > FEW && (
                            <button type="button" aria-expanded={allPlaces} onClick={() => setAllPlaces((v) => !v)} className="mt-3 min-h-11 font-semibold text-teal underline underline-offset-4 hover:text-ocean">
                              {allPlaces ? w.fewerPlaces : w.morePlaces.replaceAll('{count}', ranked.length)}
                            </button>
                          )}
                        </div>
                      )}

                      {step === 1 && departure && (
                        <div className="mt-8">
                          <div className="border-l-2 border-brass bg-shell p-6">
                            <p className="font-medium text-muted">{w.yourDate}</p>
                            <p className="display mt-2 text-4xl text-ink">{when}</p>
                            <p className="mt-2 text-ink">{own.title} · {lengthOf({ days }, site.words.tours)} · {moneyOf(departure) || priceOf(own, site.words.tours)}</p>
                          </div>
                          {errors.departure && <p role="alert" className={errorCls}>{errors.departure}</p>}
                          <button type="button" onClick={() => { setChosenDate(null); setErrors({}) }} className="mt-5 min-h-11 font-semibold text-teal underline underline-offset-4 hover:text-ocean">{w.otherDates}</button>
                        </div>
                      )}

                      {step === 1 && !departure && (
                        <div className="mt-8 space-y-10">
                          <div>
                            {errors.departure && <p role="alert" className={`${errorCls} mb-4`}>{errors.departure}</p>}
                            <p className="font-medium text-ink" id="month-label">{w.month}</p>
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
                              <label htmlFor="days" className="font-medium text-ink">{w.length}</label>
                              <span className="display text-4xl text-ocean lining-nums tabular-nums">{lengthOf({ days }, site.words.tours)}</span>
                            </div>
                            <input
                              id="days"
                              type="range"
                              min={shortest}
                              max={longest}
                              aria-valuetext={lengthOf({ days }, site.words.tours)}
                              aria-describedby={errors.days ? 'days-err' : undefined}
                              value={days}
                              onChange={(e) => setDays(Number(e.target.value))}
                              className="mt-4 h-11 w-full cursor-pointer accent-[#0b3a3a]"
                            />
                            <div className="flex justify-between text-xs text-muted"><span>{lengthOf({ days: shortest }, site.words.tours)}</span><span>{lengthOf({ days: longest }, site.words.tours)}</span></div>
                            {errors.days && <p id="days-err" role="alert" className={errorCls}>{errors.days}</p>}
                          </div>
                        </div>
                      )}

                      {step === 2 && (
                        <div className="mt-8 space-y-10">
                          <div className="flex items-center justify-between border-b border-ink/15 pb-8">
                            <p className="font-medium text-ink" id="people-label">{w.travellers}</p>
                            <div className="flex items-center gap-4" role="group" aria-labelledby="people-label">
                              <button type="button" onClick={() => setPeople(Math.max(1, people - 1))} disabled={people <= 1} aria-label="Fewer travellers" className="h-12 w-12 rounded-full border border-ink/25 text-xl transition-colors enabled:hover:bg-ocean enabled:hover:text-sand disabled:opacity-30">−</button>
                              <output aria-live="polite" className="display w-10 text-center text-5xl lining-nums tabular-nums text-ocean">{people}</output>
                              <button type="button" onClick={() => setPeople(Math.min(most, people + 1))} disabled={people >= most} aria-label="More travellers" className="h-12 w-12 rounded-full border border-ink/25 text-xl transition-colors enabled:hover:bg-ocean enabled:hover:text-sand disabled:opacity-30">+</button>
                            </div>
                          </div>
                          {errors.travellers && <p role="alert" className={errorCls}>{errors.travellers}</p>}
                          {[
                            ['pace', w.pace, paces, pace, setPace],
                            ['comfort', w.comfort, comforts, comfort, setComfort],
                          ].map(([id, label, opts, val, set]) => (
                            <div key={id}>
                              <p className="font-medium text-ink" id={`${id}-label`}>{label}</p>
                              <div className="mt-4 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-labelledby={`${id}-label`}>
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
                            ['name', w.name, 'text', 'name'],
                            ['email', w.email, 'email', 'email'],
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
                            <label htmlFor="notes" className="block font-medium text-ink">{w.notes} <span className="font-normal text-muted">(optional)</span></label>
                            <textarea
                              id="notes"
                              rows={3}
                              value={form.notes}
                              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                              placeholder={w.notesHint}
                              className="mt-2 w-full resize-none border-b-2 border-ink/25 bg-transparent py-2 text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ocean"
                            />
                          </div>
                        </div>
                      )}
                    </motion.fieldset>
                  </AnimatePresence>
                </div>

                {step === LAST && <div className="mt-8"><SendWay name="plan-channel" value={channel} onChange={setChannel} /></div>}

                {/* Honeypot: hidden from people and assistive tech, catches bots */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label htmlFor="website">Website</label>
                  <input id="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                </div>

                {sendError && (
                  <p role="alert" className="mt-6 rounded-sm border border-[#9b2c1c]/30 bg-[#9b2c1c]/5 px-4 py-3 text-sm font-medium text-[#9b2c1c]">
                    {sendError}
                  </p>
                )}

                <div className="mt-10 flex items-center justify-between gap-4 border-t border-ink/15 pt-8">
                  <button
                    type="button"
                    onClick={() => move(-1)}
                    disabled={step === 0}
                    className="min-h-12 px-5 font-medium text-ink transition-opacity hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    {buttons.back}
                  </button>
                  {/* The keys keep these two apart. Without them React turns Continue into Send during the click, and the request goes out unseen. */}
                  {step < LAST ? (
                    <button key="next" type="button" onClick={() => move(1)} className="group flex min-h-12 items-center gap-3 btn btn-main px-7 font-medium">
                      {buttons.next}
                      <Arrow to="next" className="transition-transform duration-300 group-hover:translate-x-1" />
                    </button>
                  ) : (
                    <button
                      key="send"
                      type="submit"
                      disabled={status === 'sending'}
                      className="flex min-h-12 items-center gap-3 btn btn-main px-7 font-medium disabled:cursor-wait disabled:opacity-70"
                    >
                      {status === 'sending' && <span className="h-4 w-4 animate-spin rounded-full border-2 border-sand/30 border-t-sand" aria-hidden="true" />}
                      {status === 'sending' ? 'Sending…' : buttons.request}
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
                    loading="lazy"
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
                <p className="eyebrow absolute left-6 top-5 text-sand">{own ? w.chosen : w.best}</p>
              </div>
              <div className="p-6 md:p-8" aria-live="polite">
                <p className="eyebrow text-brass">{top.place}, {top.region}</p>
                <p className="display mt-2 text-4xl">{top.title}</p>
                <dl className="mt-6 grid grid-cols-3 gap-4 border-y border-sand/15 py-5 text-sm">
                  <div><dt className="text-sand/70">{w.when}</dt><dd className="mt-1 font-semibold">{when || '—'}</dd></div>
                  <div><dt className="text-sand/70">{w.duration}</dt><dd className="mt-1 font-semibold">{lengthOf({ days }, site.words.tours)}</dd></div>
                  <div><dt className="text-sand/70">{w.travellers}</dt><dd className="mt-1 font-semibold">{people}</dd></div>
                </dl>
                {perPerson === null ? <p className="display mt-6 text-4xl text-brass">{days === top.days ? priceOf(top, site.words.tours) : site.words.tours.askPrice}</p> : <div className="mt-6 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-sm text-sand/70">{w.perPerson}</p>
                    <p className="display text-5xl text-brass"><Amounts {...perPerson} small="mt-1 text-3xl" /></p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-sand/70">{w.total}</p>
                    <p className="text-xl font-semibold"><Amounts {...total} /></p>
                  </div>
                </div>}
                <p className="mt-6 text-sm text-sand/70">{w.also}</p>
                <ul className="mt-2 space-y-1">
                  {ranked.filter(({ j }) => j !== top).slice(0, 2).map(({ j }) => (
                    <li key={j.slug}>
                      <a href={`/tours/${j.slug}`} className="link-underline text-sand/90 hover:text-brass">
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
