// Admin "Site content": every piece of fixed text, contact detail, film and
// planner price on the public site, grouped by where it appears.
import { useEffect, useId, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { useContent } from '../lib/store'
import { fillCount } from '../data/site'
import { pricePerPerson } from '../lib/estimate'
import { useUnsaved } from './unsaved'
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

const SECTIONS = [
  ['destinations', 'Places slider (Ch. 02)', true],
  ['atlas', 'The Atlas map (Ch. 03)', true],
  ['journeys', 'Journeys list (Ch. 04)', false],
  ['itinerary', 'Detailed itinerary (Ch. 05)', null],
  ['experiences', 'Travel experiences (Ch. 06)', false],
  ['testimonials', 'Testimonials (Ch. 07)', null],
  ['planner', 'Trip planner (Ch. 08)', false],
  ['footer', 'Footer call to action (Ch. 09)', false],
]

// Where the things shown in a section come from, when it isn't this page.
const NOTES = {
  destinations: 'The places are your journeys, in the order of your Journeys list: open Journeys, then New journey, to add one. Untick “Show on the home page” on a journey to leave it out.',
  atlas: 'Pins and the line follow your journeys. Add a journey, click its spot on the map and save: the Atlas redraws itself.',
  journeys: 'Every live journey takes its turn, in the order of your Journeys list.',
  itinerary: 'This opens on the starred journey (Journeys, star button). Visitors can switch to any other live journey, in the order of your Journeys list.',
}

/** Add / edit / remove rows of small text fields (offices, questions). */
function Rows({ value, onChange, fields, noun, errors = {}, at }) {
  const edit = (i, k, v) => onChange(value.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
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
            </div>
            <IconButton label={`Remove ${noun} ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>{Icon.x}</IconButton>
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
        bad.closest('details').open = true
        bad.focus()
      })
    } finally {
      setBusy(false)
    }
  }

  const sample = content?.journeys[0]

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
            {field('brand.since', 'Year founded', { hint: '(shown as “Est. 2009”)' })}
            {field('brand.email', 'Contact email', { type: 'email' })}
            {field('brand.phone', 'Phone')}
          </div>
          {field('brand.hours', 'Opening hours')}
          {field('brand.offices', 'Offices', { hint: '(e.g. “Kathmandu · Lisbon”)' })}
          {field('brand.about', 'Footer description', { multiline: true })}
          <label className="flex cursor-pointer items-center gap-3 text-sm text-ink">
            <input type="checkbox" checked={site.brand.loader} onChange={(e) => set('brand.loader')(e.target.checked)} className="h-4 w-4 accent-[#0b3a3a]" />
            Show the loading screen, once per visit
          </label>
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

        <Group title="Home page: “Our way” (Ch. 01½)" onReset={reset('manifesto')}>
          {field('manifesto.chapter', 'Chapter name')}
          {field('manifesto.text', 'Statement', { multiline: true })}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-3">
              <ImageInput label="Left photo" value={site.manifesto.image1} onChange={set('manifesto.image1')} error={err('manifesto.image1')} compact />
              {field('manifesto.alt1', 'Describe the left photo', { hint: '(screen readers)' })}
            </div>
            <div className="space-y-3">
              <ImageInput label="Right photo" value={site.manifesto.image2} onChange={set('manifesto.image2')} error={err('manifesto.image2')} compact />
              {field('manifesto.alt2', 'Describe the right photo', { hint: '(screen readers)' })}
              {field('manifesto.caption2', 'Caption under the right photo')}
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Numbers</p>
            <div className="mt-2 space-y-2">
              {site.manifesto.stats.map((st, i) => (
                <div key={i} className="grid grid-cols-[7rem_1fr_auto] items-center gap-2">
                  <input aria-label={`Number ${i + 1}`} value={st.value} onChange={(e) => set('manifesto.stats')(site.manifesto.stats.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} className={`${inputCls()} mt-0 min-h-10`} />
                  <input aria-label={`Label ${i + 1}`} value={st.label} onChange={(e) => set('manifesto.stats')(site.manifesto.stats.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className={`${inputCls()} mt-0 min-h-10`} />
                  <IconButton label="Remove number" onClick={() => set('manifesto.stats')(site.manifesto.stats.filter((_, j) => j !== i))}>{Icon.x}</IconButton>
                </div>
              ))}
            </div>
            {site.manifesto.stats.length < 4 && (
              <Button variant="ghost" className="mt-2" onClick={() => set('manifesto.stats')([...site.manifesto.stats, { value: '', label: '' }])}>{Icon.plus} Add a number</Button>
            )}
          </div>
        </Group>

        <Group title="Section headings & chapter names" note="Each section’s chapter name, heading and intro. The preview shows how the heading will read.">
          {SECTIONS.map(([key, name, hasIntro]) => {
            const h = site.sections[key]
            return (
              <fieldset key={key} className="space-y-3 rounded-md border border-ink/10 bg-sand/50 p-4">
                <legend className="px-1 text-sm font-bold text-ink">{name}</legend>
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
                {key === 'destinations' && field('sections.destinations.seconds', 'Seconds per place', { type: 'number', min: 3, max: 30, hint: '(3 to 30)' })}
                {key === 'journeys' && (
                  <div className="grid gap-3 md:grid-cols-2">
                    {field('sections.journeys.perPage', 'Tours shown at once', { type: 'number', min: 3, max: 30, hint: '(3 to 30)' })}
                    {field('sections.journeys.seconds', 'Seconds before the next tours', { type: 'number', min: 3, max: 30, hint: '(3 to 30)' })}
                  </div>
                )}
                {key === 'testimonials' && field('sections.testimonials.seconds', 'Seconds per story', { type: 'number', min: 3, max: 30, hint: '(3 to 30)' })}
                {key === 'testimonials' && <ImageInput label="Background photo" value={h.photo} onChange={set('sections.testimonials.photo')} error={err('sections.testimonials.photo')} compact />}
                {key === 'itinerary' && field('sections.itinerary.pick', 'Label above the place menu')}
                {NOTES[key] && <p className="text-sm text-muted">{NOTES[key]}</p>}
                <div className="flex justify-end">
                  <Button variant="quiet" onClick={resetSection(key)}>Restore original</Button>
                </div>
              </fieldset>
            )
          })}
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
                    e.g. {sample.title}, {sample.days} days: about ${pricePerPerson({ journey: sample, days: sample.days, factor: Number(c.factor) }).toLocaleString()} per person
                  </p>
                )}
              </div>
            ))}
          </div>
        </Group>

        <Group title="Choices: landscapes & activities" onReset={reset('lists')} note="Landscapes are the first question in the trip planner; activities are the filters on the Tours page. After adding one, tick it on the journeys it fits. If you remove one that journeys use, choose another for them.">
          {[['landscapes', 'landscape'], ['activities', 'activity']].map(([k, noun]) => (
            <fieldset key={k}>
              <legend className="mb-2 text-sm font-semibold capitalize text-ink">{k}</legend>
              <Err>{err(`lists.${k}`)}</Err>
              <Rows noun={noun} at={`lists.${k}`} errors={errors} value={site.lists[k]} onChange={set(`lists.${k}`)} fields={[['label', 'Name', true]]} />
            </fieldset>
          ))}
        </Group>

        {[
          ['menu', 'Wording: menu & footer'], ['buttons', 'Wording: buttons', '{count} becomes the number of tours.'], ['planner', 'Wording: trip planner', '{name}, {place} and {ref} are filled in for each visitor.'],
          ['tours', 'Wording: tour lists & filters'], ['tourPage', 'Wording: tour pages'], ['stories', 'Wording: “Share your story” form'], ['enquiry', 'Wording: enquiry & contact forms'], ['account', 'Wording: sign-in & My trips'],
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

        <Group title="Page: Contact" onReset={resetPage('contact')} note="The main email, phone and opening hours are under “Business details & contact”.">
          {field('pages.contact.title', 'Heading')}
          {field('pages.contact.intro', 'Intro', { multiline: true })}
          <Rows noun="office" at="pages.contact.offices" errors={errors} value={site.pages.contact.offices} onChange={set('pages.contact.offices')} fields={[['city', 'City'], ['phone', 'Phone'], ['address', 'Address'], ['email', 'Email']]} />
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

        <Group title="Search engines & browser tab" onReset={reset('seo')} note="What Google and link previews show. Keep the title under ~60 characters and the description under ~155.">
          {field('seo.title', 'Page title', { hint: `(${site.seo.title.length} characters)` })}
          {field('seo.description', 'Description', { multiline: true, hint: `(${site.seo.description.length} characters)` })}
          <div className="rounded-md border border-ink/10 bg-white p-4">
            <p className="truncate text-lg text-[#1a0dab]">{site.seo.title}</p>
            <p className="line-clamp-2 text-sm text-[#4d5156]">{site.seo.description}</p>
          </div>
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
