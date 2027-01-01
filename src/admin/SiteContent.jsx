// Admin "Site content": every piece of fixed text, contact detail, film and
// planner price on the public site, grouped by where it appears.
import { useEffect, useId, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { useContent } from '../lib/store'
import { fillCount } from '../data/site'
import { bothPrices, money, pricePerPerson } from '../lib/estimate'
import { useUnsaved } from './unsaved'
import { RecentPhotos, VisaRules } from './SiteLists'
import { Button, Err, IconButton, Icon, ImageInput, Label, Text, VideoInput, inputCls } from './ui'

const clone = (x) => JSON.parse(JSON.stringify(x))

/** A small textarea that keeps line breaks and leading/trailing spaces (for headings). */
function Raw({ label, hint, value, onChange, error, rows = 2 }) {
  const id = useId()
  return (
    <div>
      <Label htmlFor={id} hint={hint}>{label}</Label>
      <textarea id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} className={`${inputCls(error)} resize-y`} />
      <Err>{error}</Err>
    </div>
  )
}

function Group({ title, note, open, onReset, children }) {
  return (
    <details open={open} className="group/g rounded-lg border border-ink/10 bg-shell/70 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 md:px-7">
        <span className="font-semibold text-ink">{title}</span>
        <span className="text-sm text-teal transition-transform group-open/g:rotate-180" aria-hidden="true">▾</span>
      </summary>
      <div className="space-y-5 border-t border-ink/10 px-5 py-6 md:px-7">
        {note && <p className="-mt-1 text-sm text-muted">{note}</p>}
        {children}
        {onReset && (
          <div className="flex justify-end border-t border-ink/10 pt-4">
            <Button variant="quiet" onClick={onReset}>Restore original wording for this group</Button>
          </div>
        )}
      </div>
    </details>
  )
}

/** Live preview of a { before, accent, after } heading. */
function HeadingPreview({ h, count }) {
  const show = (t) => fillCount(t, count).split('\n').map((p, i) => (i ? [<br key={i} />, p] : p))
  return (
    <p className="display rounded-md bg-sand px-4 py-3 text-3xl leading-tight text-ink" aria-label="Preview">
      {show(h.before)}
      <em className="text-teal">{show(h.accent || '')}</em>
      {show(h.after || '')}
    </p>
  )
}

const LOOKS = [
  ['lemon', 'Lemon & Raspberry', 'Yellow rounded buttons, stronger headings', ['#0b3a3a', '#ffdf2b', '#c2185b']],
  ['raspberry', 'Raspberry', 'Raspberry square buttons, finer headings', ['#0b3a3a', '#d81b60', '#ff86b0']],
]

const SECTIONS = [
  ['upcoming', 'Upcoming tours', true],
  ['visa', 'Visa services', true],
  ['recent', 'Recent tours', true],
  ['destinations', 'Places slider', true],
  ['atlas', 'The Atlas globe', true],
  ['journeys', 'Journeys list', false],
  ['itinerary', 'Detailed itinerary', null],
  ['experiences', 'Travel experiences', false],
  ['testimonials', 'Testimonials', null],
  ['planner', 'Trip planner', false],
  ['footer', 'Footer call to action', false],
]

// Where the things shown in a section come from, when it isn't this page.
const NOTES = {
  upcoming: 'The tours, their photos and details are in the Upcoming tours tab. The section hides itself when no date is ahead.',
  destinations: 'The places are your journeys, in the order of your Journeys list: open Journeys, then New journey, to add one. Untick “Show in the home page places slider” on a journey to leave it out.',
  atlas: 'Every live journey has a pin, also those left out of the places slider. Add a journey, click its spot on the map and save: the Atlas redraws itself.',
  journeys: 'Every live journey takes its turn, in the order of your Journeys list.',
  itinerary: 'This opens on the first live journey in your Journeys list. Visitors can switch to any other, in the same order.',
  experiences: 'The texts and photos are in the Experiences tab.',
}

/** Add / edit / remove rows of small text fields (offices, questions). `main` names a choice only one row can have; rows with it can also be moved. */
function Rows({ value, onChange, fields, noun, errors = {}, at, main }) {
  const edit = (i, k, v) => onChange(value.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  const move = (i, d) => {
    const a = [...value]
    const [x] = a.splice(i, 1)
    a.splice(i + d, 0, x)
    onChange(a)
  }
  return (
    <div>
      <ol className="space-y-3">
        {value.map((x, i) => (
          <li key={i} className="flex gap-2 rounded-md border border-ink/10 bg-sand/60 p-4">
            <div className="grid flex-1 gap-4 md:grid-cols-2">
              {fields.map(([k, label, wide]) => (
                <div key={k} className={wide ? 'md:col-span-2' : ''}>
                  <Text label={label} multiline={wide === 'long'} value={x[k] || ''} onChange={(e) => edit(i, k, e.target.value)} error={errors[`${at}.${i}.${k}`]} />
                </div>
              ))}
              {main && (
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
                  <input type="radio" name={`${at}.main`} checked={!!x.main} onChange={() => onChange(value.map((y, j) => ({ ...y, main: j === i })))} className="h-4 w-4 accent-[#0b3a3a]" />
                  {main}
                </label>
              )}
            </div>
            <div className="flex shrink-0 flex-col">
              {main && <IconButton label={`Move ${noun} ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>{Icon.up}</IconButton>}
              {main && <IconButton label={`Move ${noun} ${i + 1} down`} disabled={i === value.length - 1} onClick={() => move(i, 1)}>{Icon.down}</IconButton>}
              <IconButton label={`Remove ${noun} ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>{Icon.x}</IconButton>
            </div>
          </li>
        ))}
      </ol>
      <Button variant="ghost" className="mt-3" onClick={() => onChange([...value, Object.fromEntries(fields.map(([k]) => [k, '']))])}>{Icon.plus} Add {noun}</Button>
    </div>
  )
}

const BODY_HINT = '(blank line = new paragraph, “## ” = heading, “- ” = list item)'

export default function SiteContent({ toast }) {
  const content = useContent()
  const count = content?.homeJourneys.length ?? 0
  const [site, setSite] = useState(null)
  const [saved, setSaved] = useState('')
  const [defaults, setDefaults] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [loadErr, setLoadErr] = useState('')

  useEffect(() => {
    api('/admin/site')
      .then((r) => {
        setSite(r.site)
        setSaved(JSON.stringify(r.site))
        setDefaults(r.defaults)
      })
      .catch((e) => setLoadErr(e.message))
  }, [])

  const dirty = useMemo(() => site && JSON.stringify(site) !== saved, [site, saved])

  useUnsaved(!!dirty)

  if (loadErr) return <p role="alert" className="text-[#9b2c1c]">{loadErr}</p>
  if (!site) return <p className="text-muted">Loading…</p>

  // set('brand.email')(value)
  const set = (path) => (v) =>
    setSite((s) => {
      const next = clone(s)
      const keys = path.split('.')
      let o = next
      keys.slice(0, -1).forEach((k) => (o = o[k]))
      o[keys.at(-1)] = v?.target ? v.target.value : v
      return next
    })
  const get = (path) => path.split('.').reduce((o, k) => o?.[k], site)
  const err = (path) => errors[path]
  const reset = (group) => () => setSite((s) => ({ ...s, [group]: clone(defaults[group]) }))
  const resetSection = (key) => () => setSite((s) => ({ ...s, sections: { ...s.sections, [key]: clone(defaults.sections[key]) } }))

  // For a group inside a group, such as words.menu
  const resetIn = (group, key) => () => setSite((s) => ({ ...s, [group]: { ...s[group], [key]: clone(defaults[group][key]) } }))
  const resetPage = (key) => () => setSite((s) => ({ ...s, pages: { ...s.pages, [key]: clone(defaults.pages[key]) } }))

  const field = (path, label, extra = {}) => <Text label={label} value={get(path) ?? ''} onChange={set(path)} error={err(path)} {...extra} />

  /** A field for every piece of wording in a group, each labelled with the original words. */
  const wordFields = (group, key) => (
    <div className="grid gap-5 md:grid-cols-2">
      {Object.entries(defaults[group][key]).map(([k, original]) => (
        <div key={k} className={original.length > 60 ? 'md:col-span-2' : ''}>{field(`${group}.${key}.${k}`, original, { multiline: original.length > 60 })}</div>
      ))}
    </div>
  )

  const clips = site.hero.clips
  const setClip = (i, k, v) => set('hero.clips')(clips.map((c, j) => (j === i ? { ...c, [k]: v } : c)))
  const moveClip = (i, d) => {
    const a = [...clips]
    const [c] = a.splice(i, 1)
    a.splice(i + d, 0, c)
    set('hero.clips')(a)
  }

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      const r = await api('/admin/site', { method: 'PUT', body: site })
      setSite(r.site)
      setSaved(JSON.stringify(r.site))
      toast('Site content saved')
    } catch (er) {
      setErrors(er.errors || {})
      toast(Object.values(er.errors || {})[0] || er.message, 'error')
      // The problem may be in a closed group: open it and go there.
      requestAnimationFrame(() => {
        const bad = document.querySelector('[aria-invalid="true"]')
        if (!bad) return
        for (let d = bad.closest('details'); d; d = d.parentElement.closest('details')) d.open = true
        bad.focus()
      })
    } finally {
      setBusy(false)
    }
  }

  const sample = content?.journeys.find((j) => (j.price || j.priceIls) && j.days)

  return (
    <form onSubmit={save} noValidate className="mx-auto max-w-4xl">
      <h1 className="display text-5xl text-ink">Site content</h1>
      <p className="mt-2 max-w-2xl text-muted">
        All the fixed wording, contact details, background films and planner prices on the website. Changes go live when you press
        Save. In headings, the <em>accent</em> is the italic coloured part; press Enter for a line break; <code>{'{count}'}</code> becomes the number of journeys on the home page.
      </p>

      <div className="mt-8 space-y-4">
        <Group title="Business details & contact" open onReset={reset('brand')}>
          <div className="grid gap-5 md:grid-cols-2">
            {field('brand.name', 'Business name')}
            {field('brand.email', 'Contact email', { type: 'email' })}
            {field('brand.phone', 'Phone')}
            {field('brand.short', 'Short name', { hint: '(beside the logo and in emails)' })}
          </div>
          <fieldset className="rounded-md border border-ink/10 bg-sand/50 p-4">
            <legend className="px-1 text-sm font-bold text-ink">Look of the website</legend>
            <div role="radiogroup" aria-label="Look of the website" className="grid gap-3 sm:grid-cols-2">
              {LOOKS.map(([k, label, text, colours]) => (
                <label key={k} className="flex cursor-pointer items-center gap-3 rounded-md border border-ink/15 bg-shell p-3 text-sm text-ink has-checked:border-ocean">
                  <input type="radio" name="look" checked={site.brand.look === k} onChange={() => set('brand.look')(k)} className="h-4 w-4 shrink-0 accent-[#0b3a3a]" />
                  <span aria-hidden="true" className="flex shrink-0">{colours.map((c) => <span key={c} className="-ml-1.5 h-6 w-6 rounded-full border-2 border-shell first:ml-0" style={{ background: c }} />)}</span>
                  <span><span className="block font-semibold">{label}</span><span className="text-muted">{text}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="space-y-4 rounded-md border border-ink/10 bg-sand/50 p-4">
            <legend className="px-1 text-sm font-bold text-ink">Trip requests & enquiries</legend>
            {field('brand.whatsapp', 'WhatsApp number', { type: 'tel', hint: '(with the country code, e.g. +972 52 123 4567)' })}
            <div role="radiogroup" aria-label="How visitors send them" className="space-y-2">
              {[['choose', 'Visitors choose: email or WhatsApp'], ['email', 'Email only'], ['whatsapp', 'WhatsApp only']].map(([k, label]) => (
                <label key={k} className="flex cursor-pointer items-center gap-3 text-sm text-ink">
                  <input type="radio" name="contactBy" checked={site.brand.contactBy === k} onChange={() => set('brand.contactBy')(k)} className="h-4 w-4 accent-[#0b3a3a]" />
                  {label}
                </label>
              ))}
            </div>
            <p className="text-sm text-muted">Without a number, everything goes by email. With WhatsApp, the visitor’s own WhatsApp opens with the details written in, and they press Send. Every request is also saved here and emailed to you, so none is lost.</p>
          </fieldset>
          {field('brand.hours', 'Opening hours')}
          {field('brand.offices', 'Offices line in the footer', { hint: '(leave empty to list the offices’ towns by themselves)' })}
          {field('brand.facebook', 'Facebook page', { type: 'url', hint: '(full address; leave empty to hide the link)' })}
          {field('brand.about', 'Footer description', { multiline: true })}
          <label className="flex cursor-pointer items-center gap-3 text-sm text-ink">
            <input type="checkbox" checked={site.brand.loader} onChange={(e) => set('brand.loader')(e.target.checked)} className="h-4 w-4 accent-[#0b3a3a]" />
            Show the loading screen, once per visit
          </label>
          {field('brand.loaderName', 'Name on every loading screen', { maxLength: 30, hint: '(also shown for a moment between pages)' })}
        </Group>

        <Group title="Home page: hero & background films" onReset={reset('hero')} note="The films play one after another, each for the number of seconds below, with a slow fade between them.">
          {field('hero.chapter', 'Chapter name', { hint: '(on the thin line at the bottom of the first screen)' })}
          <div className="grid gap-5 md:grid-cols-3">
            {field('hero.line1', 'Headline, line 1')}
            {field('hero.line2', 'Headline, line 2')}
            {field('hero.line3', 'Headline, line 3', { hint: '(italic)' })}
          </div>
          {field('hero.subtitle', 'Subtitle', { multiline: true, hint: '({count} = journeys on the home page)' })}
          <p className="-mt-3 text-sm text-muted">Preview: {fillCount(site.hero.subtitle, count)}</p>
          <div className="grid gap-5 md:grid-cols-[1fr_12rem]">
            <ImageInput label="Still image shown before the first film loads" value={site.hero.poster} onChange={set('hero.poster')} error={err('hero.poster')} compact />
            {field('hero.seconds', 'Seconds per film', { type: 'number', min: 3, max: 30 })}
          </div>

          <div>
            <p className="text-sm font-semibold text-ink">Background films</p>
            <Err>{err('hero.clips')}</Err>
            <ol className="mt-3 space-y-4">
              {clips.map((c, i) => (
                <li key={i} className="rounded-md border border-ink/10 bg-sand/60 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Film {i + 1}</span>
                    <span className="flex">
                      <IconButton label="Move up" disabled={i === 0} onClick={() => moveClip(i, -1)}>{Icon.up}</IconButton>
                      <IconButton label="Move down" disabled={i === clips.length - 1} onClick={() => moveClip(i, 1)}>{Icon.down}</IconButton>
                      <IconButton label="Remove film" disabled={clips.length === 1} onClick={() => set('hero.clips')(clips.filter((_, j) => j !== i))}>{Icon.x}</IconButton>
                    </span>
                  </div>
                  <div className="space-y-4">
                    <VideoInput label="Film" value={c.video} onChange={(v) => setClip(i, 'video', v)} error={err(`hero.clips.${i}`)} />
                    <VideoInput label="Smaller version for phones" hint="(optional, e.g. 720p)" value={c.small} onChange={(v) => setClip(i, 'small', v)} />
                    <div className="grid gap-4 md:grid-cols-3">
                      <Text label="Caption" hint="(beside the buttons, large screens)" value={c.caption} onChange={(e) => setClip(i, 'caption', e.target.value)} />
                      <Text label="Short name" value={c.label} onChange={(e) => setClip(i, 'label', e.target.value)} />
                      <Text label="Credit" hint="(footer)" value={c.credit} onChange={(e) => setClip(i, 'credit', e.target.value)} />
                    </div>
                    <label className="flex cursor-pointer items-center gap-3 text-sm text-ink">
                      <input type="checkbox" checked={c.bright} onChange={(e) => setClip(i, 'bright', e.target.checked)} className="h-4 w-4 accent-[#0b3a3a]" />
                      Bright footage: darken it a little so the white headline stays readable
                    </label>
                  </div>
                </li>
              ))}
            </ol>
            {clips.length < 6 && (
              <Button variant="ghost" className="mt-3" onClick={() => set('hero.clips')([...clips, { label: '', caption: '', video: '', small: '', bright: false, credit: '' }])}>
                {Icon.plus} Add a film
              </Button>
            )}
          </div>
        </Group>

        <Group title="Home page: visa checker" onReset={reset('visa')} note="Visitors choose a passport, a country and a reason, and see your answer. Only confirmed answers are shown; for all others they are asked to write to you. Visa rules change often, so check each one with the embassy or its official website first.">
          <label className="flex cursor-pointer items-center gap-3 text-sm text-ink">
            <input type="checkbox" checked={site.sections.visa.show} onChange={(e) => set('sections.visa.show')(e.target.checked)} className="h-4 w-4 accent-[#0b3a3a]" />
            Show the visa checker on the home page
          </label>
          <div className="grid gap-5 md:grid-cols-2">
            {field('visa.from', 'Passport chosen at first')}
            {field('visa.to', 'Country chosen at first')}
          </div>
          {field('visa.papers', 'Papers most trips need', { multiline: true, hint: '(one per line)' })}
          <Raw label="Countries in the list" rows={8} hint="(one per line; visitors can also write their own)" value={site.visa.countries} onChange={set('visa.countries')} />
          <VisaRules value={site.visa.rules} onChange={set('visa.rules')} words={site.words.visa} purposes={site.lists.purposes} errors={errors} />
          <p className="text-sm text-muted">The heading is under “Section headings”, the reasons for travel (holiday, business…) under “Choices”, the questions under “Wording: visa checker”, and the rest of the page under “Page: Visas”.</p>
        </Group>

        <Group title="Home page: recent tours photos" onReset={reset('recent')} note="One large photo at a time, in this order. Use photos you took or may use, and ask the people in them first.">
          <label className="flex cursor-pointer items-center gap-3 text-sm text-ink">
            <input type="checkbox" checked={site.sections.recent.show} onChange={(e) => set('sections.recent.show')(e.target.checked)} className="h-4 w-4 accent-[#0b3a3a]" />
            Show the photos on the home page
          </label>
          {field('sections.recent.seconds', 'Seconds per photo', { type: 'number', min: 3, max: 30, hint: '(3 to 30)' })}
          <RecentPhotos value={site.recent.photos} onChange={set('recent.photos')} errors={errors} />
        </Group>

        <Group title="Section headings & chapter names" note="Each section’s chapter name, heading and intro. The preview shows how the heading will read.">
          {SECTIONS.map(([key, name, hasIntro]) => {
            const h = site.sections[key]
            return (
              <fieldset key={key} className="space-y-3 rounded-md border border-ink/10 bg-sand/50 p-4">
                <legend className="px-1 text-sm font-bold text-ink">{name} ({content?.chapters[key] ? `Ch. ${content.chapters[key]}` : 'hidden'})</legend>
                {field(`sections.${key}.chapter`, 'Chapter name')}
                {hasIntro !== null && (
                  <>
                    <div className="grid gap-3 md:grid-cols-3">
                      <Raw label="Heading start" value={h.before} onChange={set(`sections.${key}.before`)} />
                      <Raw label="Accent" hint="(italic)" value={h.accent} onChange={set(`sections.${key}.accent`)} />
                      <Raw label="Heading end" value={h.after} onChange={set(`sections.${key}.after`)} />
                    </div>
                    <HeadingPreview h={h} count={count} />
                  </>
                )}
                {hasIntro && (
                  <Raw
                    label="Intro"
                    rows={3}
                    hint={key === 'atlas' ? '({route} = “, from Patagonia to Kyoto”, worked out from the map)' : undefined}
                    value={h.intro}
                    onChange={set(`sections.${key}.intro`)}
                  />
                )}
                {(key === 'upcoming' || key === 'experiences') && (
                  <label className="flex cursor-pointer items-center gap-3 text-sm text-ink">
                    <input type="checkbox" checked={h.show} onChange={(e) => set(`sections.${key}.show`)(e.target.checked)} className="h-4 w-4 accent-[#0b3a3a]" />
                    Show this chapter on the home page
                  </label>
                )}
                {key === 'destinations' && field('sections.destinations.seconds', 'Seconds per place', { type: 'number', min: 3, max: 30, hint: '(3 to 30)' })}
                {key === 'journeys' && (
                  <div className="grid gap-3 md:grid-cols-2">
                    {field('sections.journeys.perPage', 'Tours shown at once', { type: 'number', min: 3, max: 30, hint: '(3 to 30)' })}
                    {field('sections.journeys.seconds', 'Seconds before the next tours', { type: 'number', min: 3, max: 30, hint: '(3 to 30)' })}
                  </div>
                )}
                {key === 'testimonials' && field('sections.testimonials.seconds', 'Seconds per story', { type: 'number', min: 3, max: 30, hint: '(3 to 30)' })}
                {key === 'testimonials' && <ImageInput label="Photo beside the stories" value={h.photo} onChange={set('sections.testimonials.photo')} error={err('sections.testimonials.photo')} compact />}
                {key === 'itinerary' && field('sections.itinerary.pick', 'Label above the place menu')}
                {NOTES[key] && <p className="text-sm text-muted">{NOTES[key]}</p>}
                <div className="flex justify-end">
                  <Button variant="quiet" onClick={resetSection(key)}>Restore original</Button>
                </div>
              </fieldset>
            )
          })}
        </Group>

        <Group title="Prices: dollars & shekels" note="Tours, dates and upcoming tours each have a dollar and a shekel price. Fill in one, and the website works out the other from this rate, to the nearest 5. A price you typed yourself never changes.">
          <Text label="Shekels for one US dollar" type="number" step="0.01" min={0} hint="(e.g. 3.5; leave empty to show only the prices you typed)" value={site.prices.ilsPerDollar || ''} onChange={set('prices.ilsPerDollar')} error={err('prices.ilsPerDollar')} />
          {Number(site.prices.ilsPerDollar) > 0 && <p className="text-sm text-muted">For example, {money(bothPrices({ ils: 350 }, Number(site.prices.ilsPerDollar)))} and {money(bothPrices({ usd: 1000 }, Number(site.prices.ilsPerDollar)))}.</p>}
        </Group>

        <Group title="Journey pages: booking" onReset={reset('booking')}>
          {field('booking.depositNote', 'Deposit note', { multiline: true, hint: '(under the departure dates)' })}
          {field('booking.noDates', 'Message when a journey has no upcoming dates', { multiline: true })}
          <p className="text-sm text-muted">Departure dates themselves are set on each journey: Journeys → Edit → Departure dates.</p>
        </Group>

        <Group
          title="Trip planner: pace & comfort pricing"
          onReset={reset('planner')}
          note="At a journey’s usual length, or on a chosen departure date, visitors see that journey’s own price. For any other length it is the daily rate × days. The comfort factor then changes it: 1 = the normal price; 1.45 = 45% more."
        >
          <div className="space-y-2">
            <p className="text-sm font-semibold text-ink">Pace options</p>
            {site.planner.paces.map((p, i) => (
              <div key={p.id} className="grid gap-2 md:grid-cols-[12rem_1fr]">
                <input aria-label={`Pace ${i + 1} name`} value={p.label} onChange={(e) => set('planner.paces')(site.planner.paces.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className={`${inputCls()} mt-0 min-h-10`} />
                <input aria-label={`Pace ${i + 1} description`} value={p.hint} onChange={(e) => set('planner.paces')(site.planner.paces.map((x, j) => (j === i ? { ...x, hint: e.target.value } : x)))} className={`${inputCls()} mt-0 min-h-10`} />
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-ink">Comfort levels</p>
            {site.planner.comforts.map((c, i) => (
              <div key={c.id}>
                <div className="grid items-center gap-2 md:grid-cols-[12rem_1fr_7rem]">
                  <input aria-label={`Comfort ${i + 1} name`} value={c.label} onChange={(e) => set('planner.comforts')(site.planner.comforts.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className={`${inputCls()} mt-0 min-h-10`} />
                  <input aria-label={`Comfort ${i + 1} description`} value={c.hint} onChange={(e) => set('planner.comforts')(site.planner.comforts.map((x, j) => (j === i ? { ...x, hint: e.target.value } : x)))} className={`${inputCls()} mt-0 min-h-10`} />
                  <input
                    aria-label={`Comfort ${i + 1} price factor`}
                    type="number"
                    step="0.05"
                    min="0.3"
                    max="5"
                    value={c.factor}
                    onChange={(e) => set('planner.comforts')(site.planner.comforts.map((x, j) => (j === i ? { ...x, factor: e.target.value } : x)))}
                    className={`${inputCls(err(`planner.comforts.${c.id}`))} mt-0 min-h-10`}
                  />
                </div>
                <Err>{err(`planner.comforts.${c.id}`)}</Err>
                {sample && Number(c.factor) > 0 && (
                  <p className="mt-1 text-xs text-muted">
                    e.g. {sample.title}, {sample.days} days: about {money(pricePerPerson({ journey: sample, days: sample.days, factor: Number(c.factor) }))} per person
                  </p>
                )}
              </div>
            ))}
          </div>
        </Group>

        <Group title="Choices: landscapes & activities" onReset={reset('lists')} note="Landscapes are the first question in the trip planner; activities are the filters on the Tours page. After adding one, tick it on the journeys it fits. If you remove one that journeys use, choose another for them.">
          {[['landscapes', 'landscape'], ['activities', 'activity'], ['purposes', 'reason']].map(([k, noun]) => (
            <fieldset key={k}>
              <legend className="mb-2 text-sm font-semibold capitalize text-ink">{k === 'purposes' ? 'Reasons for travel (visa)' : k}</legend>
              <Err>{err(`lists.${k}`)}</Err>
              <Rows noun={noun} at={`lists.${k}`} errors={errors} value={site.lists[k]} onChange={set(`lists.${k}`)} fields={[['label', 'Name', true]]} />
            </fieldset>
          ))}
        </Group>

        {[
          ['upcoming', 'Wording: upcoming tours', '{title} and {date} are filled in for each tour.'], ['menu', 'Wording: menu & footer'], ['buttons', 'Wording: buttons', '{count} becomes the number of tours.'], ['planner', 'Wording: trip planner', '{name}, {place} and {ref} are filled in for each visitor.'],
          ['tours', 'Wording: tour lists & filters'], ['tourPage', 'Wording: tour pages'], ['stories', 'Wording: “Share your story” form'], ['enquiry', 'Wording: enquiry & contact forms'], ['visa', 'Wording: visa checker'], ['whatsapp', 'Wording: email or WhatsApp', '{name} and {ref} are filled in for each visitor.'], ['account', 'Wording: sign-in & My trips'],
        ].map(([key, title, note]) => (
          <Group key={key} title={title} onReset={resetIn('words', key)} note={`Each field is labelled with its original wording. Leave one empty to go back to it. ${note || ''}`}>
            {wordFields('words', key)}
          </Group>
        ))}

        <Group title="Wording: service form questions" onReset={reset('forms')} note="Each field is labelled with its original wording.">
          {Object.keys(defaults.forms).map((key) => (
            <fieldset key={key} className="rounded-md border border-ink/10 bg-sand/50 p-4">
              <legend className="px-1 text-sm font-bold text-ink">{site.pages.services.items.find((x) => x.id === key)?.label || key}</legend>
              {wordFields('forms', key)}
            </fieldset>
          ))}
        </Group>

        <Group title="Emails to visitors" onReset={reset('emails')} note="{name} is the visitor’s first name, {place} the journey’s place and {ref} the reference number. The trip details are added below your text.">
          {[['trip', 'After a trip request'], ['enquiry', 'After an enquiry'], ['reset', 'Password reset']].map(([key, title]) => (
            <fieldset key={key} className="space-y-4 rounded-md border border-ink/10 bg-sand/50 p-4">
              <legend className="px-1 text-sm font-bold text-ink">{title}</legend>
              {field(`emails.${key}.subject`, 'Subject')}
              {field(`emails.${key}.text`, 'Text', { multiline: true })}
              {key === 'reset' && field('emails.reset.button', 'Button')}
              {field(`emails.${key}.note`, 'Small print', { multiline: true })}
            </fieldset>
          ))}
        </Group>

        <Group title="Page: not found" onReset={resetPage('notFound')} note="Shown when a link leads nowhere.">
          {field('pages.notFound.title', 'Heading')}
          {field('pages.notFound.intro', 'Text', { multiline: true })}
        </Group>

        <Group title="Page: All tours" onReset={resetPage('tours')} note="The tours, their photos and filters come from the Journeys tab.">
          <div className="grid gap-3 md:grid-cols-3">
            <Raw label="Heading start" value={site.pages.tours.before} onChange={set('pages.tours.before')} />
            <Raw label="Accent" hint="(italic)" value={site.pages.tours.accent} onChange={set('pages.tours.accent')} />
            <Raw label="Heading end" value={site.pages.tours.after} onChange={set('pages.tours.after')} />
          </div>
          <HeadingPreview h={site.pages.tours} count={count} />
          {field('pages.tours.intro', 'Intro', { multiline: true })}
        </Group>

        <Group title="Page: About us" onReset={resetPage('about')}>
          {field('pages.about.title', 'Heading')}
          {field('pages.about.intro', 'Intro', { multiline: true })}
          <ImageInput label="Photo" value={site.pages.about.photo} onChange={set('pages.about.photo')} error={err('pages.about.photo')} compact />
          {field('pages.about.photoAlt', 'Describe the photo', { hint: '(screen readers)' })}
          <Raw label="Text" rows={14} hint={BODY_HINT} value={site.pages.about.body} onChange={set('pages.about.body')} />
        </Group>

        <Group title="Page: Contact & offices" onReset={resetPage('contact')} note="The main email, phone, WhatsApp number, Facebook page and opening hours are under “Business details & contact”. Changing an office here does not change those.">
          {field('pages.contact.title', 'Heading')}
          {field('pages.contact.intro', 'Intro', { multiline: true })}
          <Rows noun="office" at="pages.contact.offices" errors={errors} value={site.pages.contact.offices} onChange={set('pages.contact.offices')} main="Main office" fields={[['country', 'Country'], ['city', 'Town or city'], ['name', 'Contact person'], ['phone', 'Phone (with the country code)'], ['address', 'Address', true], ['email', 'Email']]} />
        </Group>

        <Group title="Page: Services" onReset={resetPage('services')} note="Each service has its own enquiry form. Enquiries arrive in the Enquiries tab.">
          {field('pages.services.title', 'Heading')}
          {field('pages.services.intro', 'Intro', { multiline: true })}
          {site.pages.services.items.map((x, i) => (
            <div key={x.id} className="grid gap-3 md:grid-cols-[12rem_1fr]">
              {field(`pages.services.items.${i}.label`, `Service ${i + 1}`)}
              {field(`pages.services.items.${i}.text`, 'Description')}
            </div>
          ))}
        </Group>

        <Group title="Page: Visas" onReset={resetPage('visa')} note="The checker at the top of this page is set under “Home page: visa checker”.">
          {field('pages.visa.title', 'Heading')}
          {field('pages.visa.intro', 'Intro', { multiline: true })}
          {field('pages.visa.stepsTitle', 'Heading above the steps')}
          <Rows noun="step" at="pages.visa.steps" errors={errors} value={site.pages.visa.steps} onChange={set('pages.visa.steps')} fields={[['title', 'Step', true], ['text', 'Text', 'long']]} />
          {field('pages.visa.formTitle', 'Heading beside the form')}
        </Group>

        <Group title="Page: FAQ" onReset={resetPage('faq')} note="Questions without an answer are dropped when you save.">
          {field('pages.faq.title', 'Heading')}
          {field('pages.faq.intro', 'Intro', { multiline: true })}
          <Rows noun="question" at="pages.faq.questions" errors={errors} value={site.pages.faq.questions} onChange={set('pages.faq.questions')} fields={[['q', 'Question', true], ['a', 'Answer', 'long']]} />
        </Group>

        {[['terms', 'Page: Terms'], ['privacy', 'Page: Privacy']].map(([key, title]) => (
          <Group key={key} title={title} onReset={resetPage(key)} note="This is sample wording, not legal advice. Have it checked before the site goes live.">
            {field(`pages.${key}.title`, 'Heading')}
            {field(`pages.${key}.updated`, 'Line under the heading', { hint: '(e.g. “Last updated 1 March 2027”)' })}
            <Raw label="Text" rows={16} hint={BODY_HINT} value={site.pages[key].body} onChange={set(`pages.${key}.body`)} />
          </Group>
        ))}

        <Group title="Newsletter signup (footer)" onReset={reset('newsletter')}>
          {field('newsletter.title', 'Heading')}
          {field('newsletter.text', 'Line under the heading')}
          {field('newsletter.thanks', 'Thank-you message')}
        </Group>

        <Group title="Search engines & browser tab" onReset={() => setSite((x) => ({ ...x, seo: { ...clone(defaults.seo), google: x.seo.google, bing: x.seo.bing } }))} note="What Google and link previews show. Keep the title under ~60 characters and the description under ~155.">
          {field('seo.title', 'Page title', { hint: `(${site.seo.title.length} characters)` })}
          {field('seo.description', 'Description', { multiline: true, hint: `(${site.seo.description.length} characters)` })}
          <div className="rounded-md border border-ink/10 bg-white p-4">
            <p className="truncate text-lg text-[#1a0dab]">{site.seo.title}</p>
            <p className="line-clamp-2 text-sm text-[#4d5156]">{site.seo.description}</p>
          </div>
          {field('seo.tour', 'Title of every tour page', { hint: '({place}, {title} and {region} are filled in for each tour)' })}
          {Object.keys(defaults.seo.pages).map((k) => (
            <fieldset key={k} className="space-y-4 rounded-md border border-ink/10 bg-sand/50 p-4">
              <legend className="px-1 text-sm font-bold text-ink">Page: {k === 'tours' ? site.words.menu.allTours : site.words.menu[k]}</legend>
              {field(`seo.pages.${k}.title`, 'Title', { hint: `(${site.seo.pages[k].title.length} characters; the business name is added)` })}
              {field(`seo.pages.${k}.description`, 'Description', { multiline: true, hint: `(${site.seo.pages[k].description.length} characters)` })}
            </fieldset>
          ))}
          {field('seo.google', 'Google Search Console code', { hint: '(paste the whole tag Google gives you; it proves the site is yours)' })}
          {field('seo.bing', 'Bing Webmaster code', { hint: '(optional)' })}
        </Group>
      </div>

      <div className="sticky bottom-0 z-10 -mx-5 mt-6 flex items-center justify-between gap-4 border-t border-ink/10 bg-sand/95 px-5 py-4 backdrop-blur">
        <p className="text-sm text-muted" aria-live="polite">{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</p>
        <div className="flex gap-2">
          <Button variant="quiet" disabled={!dirty} onClick={() => setSite(JSON.parse(saved))}>Discard changes</Button>
          <Button type="submit" busy={busy} disabled={!dirty}>Save</Button>
        </div>
      </div>
    </form>
  )
}
