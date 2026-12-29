import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { useContent } from '../lib/store'
import LocationPicker from './LocationPicker'
import { months } from '../data/options'
import { mayLeave, useUnsaved } from './unsaved'
import { Button, Chips, Err, IconButton, Icon, ImageInput, Text } from './ui'

const blank = {
  slug: '', title: '', place: '', region: '', kicker: '', summary: '',
  days: 7, level: 'Moderate', group: '2 to 10', price: '', priceIls: '', priceText: '', rate: '',
  coords: ['', ''], landscape: [], activities: [], onHome: true, months: [], image: '', alt: '', gallery: [], credit: '',
  itinerary: [{ day: '01', title: '', text: '', image: '' }], includes: [''],
  departures: [],
}

const STATUS = [
  { id: 'open', label: 'Available' },
  { id: 'limited', label: 'Few places left' },
  { id: 'soldout', label: 'Sold out' },
]
const todayISO = () => new Date().toISOString().slice(0, 10)

const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)

function Section({ title, children, note }) {
  return (
    <fieldset className="rounded-lg border border-ink/10 bg-shell/60 p-5 md:p-7">
      <legend className="px-2 text-xs font-bold uppercase tracking-[0.2em] text-teal">{title}</legend>
      {note && <p className="-mt-1 mb-5 text-sm text-muted">{note}</p>}
      <div className="space-y-5">{children}</div>
    </fieldset>
  )
}

export default function JourneyEditor({ item, onClose, onSaved }) {
  const content = useContent()
  const { landscapes, activities } = content.site.lists
  const isNew = !item
  const [f, setF] = useState(() => (item ? { ...blank, ...item, days: item.days ?? '', price: item.price ?? '', priceIls: item.priceIls ?? '', rate: item.rate ?? '', includes: item.includes?.length ? item.includes : [''] } : blank))
  const [start] = useState(() => JSON.stringify(f))
  useUnsaved(JSON.stringify(f) !== start)
  const cancel = () => mayLeave() && onClose()
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const top = useRef(null)

  useEffect(() => {
    top.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [])

  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }))
  const setDay = (i, k, v) => setF((x) => ({ ...x, itinerary: x.itinerary.map((d, j) => (j === i ? { ...d, [k]: v } : d)) }))
  const moveDay = (i, dir) =>
    setF((x) => {
      const a = [...x.itinerary]
      const [d] = a.splice(i, 1)
      a.splice(i + dir, 0, d)
      return { ...x, itinerary: a }
    })

  const onPlace = (e) => {
    const place = e.target.value
    setF((x) => ({ ...x, place, slug: slugTouched ? x.slug : slugify(place) }))
  }

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    setMessage('')
    const body = {
      ...f,
      coords: f.coords.map((c) => (c === '' || c == null ? null : Number(c))),
      gallery: f.gallery.filter(Boolean),
      includes: f.includes.filter((x) => x.trim()),
      itinerary: f.itinerary.map((d) => ({ ...d, image: d.image || f.image })),
      departures: (f.departures || []).map((d) => ({ ...d, price: d.price === '' ? null : d.price, seats: d.seats === '' ? null : d.seats })),
    }
    try {
      if (isNew) await api('/admin/journeys', { method: 'POST', body })
      else await api(`/admin/journeys/${item.id}`, { method: 'PUT', body })
      onSaved(isNew ? `“${f.title}” created` : `“${f.title}” saved`)
    } catch (err) {
      setErrors(err.errors || {})
      setMessage(err.message)
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus())
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} noValidate className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <button type="button" onClick={cancel} className="text-sm font-semibold text-teal hover:text-ocean">← All journeys</button>
          <h1 ref={top} tabIndex={-1} className="display mt-2 text-5xl text-ink outline-none">{isNew ? 'New journey' : f.title || 'Edit journey'}</h1>
        </div>
        {!isNew && (
          <a href={`/tours/${item.slug}`} target="_blank" rel="noreferrer" className="text-sm font-semibold text-teal hover:text-ocean">
            View on site ↗
          </a>
        )}
      </div>

      <Section title="Basics">
        <div className="grid gap-5 md:grid-cols-2">
          <Text label="Title" value={f.title} onChange={set('title')} error={errors.title} placeholder="Arctic Islands by Sea" />
          <Text label="Tagline" value={f.kicker} onChange={set('kicker')} error={errors.kicker} placeholder="Fishing villages above the Arctic Circle" />
          <Text label="Place" value={f.place} onChange={onPlace} error={errors.place} placeholder="Lofoten" />
          <Text label="Country or region" value={f.region} onChange={set('region')} error={errors.region} placeholder="Norway" />
        </div>
        <Text
          label="Web address"
          hint={`(${window.location.host}/tours/${f.slug || '…'}${!isNew && f.slug !== item.slug ? ', the old address will lead here' : ''})`}
          value={f.slug}
          onChange={(e) => {
            setSlugTouched(true)
            set('slug')(slugify(e.target.value))
          }}
          error={errors.slug}
        />
        <Text label="Summary" multiline value={f.summary} onChange={set('summary')} error={errors.summary} hint="(2–3 sentences shown on the journey page)" />
      </Section>

      <Section title="Trip details" note="Fill in the price in dollars, in shekels, or both. An empty one is worked out from your exchange rate (Site content, Prices). The planner uses the daily rate for other lengths; leave it blank to use price ÷ days. Without any price, visitors see your own words, or “Ask us for the price”.">
        <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3">
          <Text label="Days" type="number" min={1} max={60} value={f.days} onChange={set('days')} error={errors.days} hint="(optional)" />
          <Text label="Price from ($)" type="number" min={0} value={f.price} onChange={set('price')} error={errors.price} hint="(optional)" />
          <Text label="Price from (₪)" type="number" min={0} value={f.priceIls} onChange={set('priceIls')} error={errors.priceIls} hint="(optional)" />
          <Text label="Daily rate ($)" type="number" min={0} value={f.rate} onChange={set('rate')} error={errors.rate} placeholder={f.days && f.price ? String(Math.round(f.price / f.days)) : ''} />
          <Text label="Difficulty" value={f.level} onChange={set('level')} error={errors.level} />
          <Text label="Group size" value={f.group} onChange={set('group')} error={errors.group} />
        </div>
        <Text label="Price in your own words" hint="(used when both prices are empty)" value={f.priceText} onChange={set('priceText')} />
        <Chips label="Landscapes (used by the trip planner)" options={landscapes} value={f.landscape} onChange={set('landscape')} error={errors.landscape} />
        <Chips label="Activities (filters on the Tours page)" options={activities} value={f.activities} onChange={set('activities')} error={errors.activities} />
        <label className="flex cursor-pointer items-center gap-3 text-sm text-ink">
          <input type="checkbox" checked={f.onHome !== false} onChange={(e) => setF((x) => ({ ...x, onHome: e.target.checked }))} className="h-4 w-4 accent-[#0b3a3a]" />
          Show in the home page places slider (the globe, the tour list and the Tours page show every live journey either way)
        </label>
        <Chips label="Best months to travel" options={months} value={f.months} onChange={set('months')} error={errors.months} />
      </Section>

      <Section
        title="Departure dates"
        note="Real dates visitors can pick on the journey page. Leave both prices empty to use the journey’s “Price from”. Past dates disappear from the website by themselves."
      >
        {(f.departures || []).length === 0 && <p className="text-sm text-muted">No dates yet. The journey page will invite visitors to ask about dates instead.</p>}
        <ul className="space-y-3">
          {(f.departures || []).map((d, i) => {
            const past = d.date && d.date < todayISO()
            const setDep = (k, v) => set('departures')(f.departures.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
            return (
              <li key={i} className={`rounded-md border border-ink/10 bg-sand/60 p-3 ${past ? 'opacity-60' : ''}`}>
                <div className="grid items-end gap-3 sm:grid-cols-2 md:grid-cols-[10rem_1fr_6rem_6.5rem_6.5rem_auto]">
                  <label className="text-sm font-semibold text-ink">
                    Date
                    <input type="date" value={d.date || ''} onChange={(e) => setDep('date', e.target.value)} className="mt-1.5 min-h-10 w-full rounded-md border border-ink/20 bg-shell px-3 text-ink outline-none focus:border-ocean" />
                  </label>
                  <label className="text-sm font-semibold text-ink">
                    Status
                    <select value={d.status || 'open'} onChange={(e) => setDep('status', e.target.value)} className="mt-1.5 min-h-10 w-full rounded-md border border-ink/20 bg-shell px-3 text-ink outline-none focus:border-ocean">
                      {STATUS.map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold text-ink">
                    Places left
                    <input type="number" min="0" max="99" value={d.seats ?? ''} placeholder="—" onChange={(e) => setDep('seats', e.target.value === '' ? '' : Number(e.target.value))} className="mt-1.5 min-h-10 w-full rounded-md border border-ink/20 bg-shell px-3 text-ink outline-none focus:border-ocean" />
                  </label>
                  <label className="text-sm font-semibold text-ink">
                    Price ($)
                    <input type="number" min="0" value={d.price ?? ''} placeholder={String(f.price || '')} onChange={(e) => setDep('price', e.target.value === '' ? '' : Number(e.target.value))} className="mt-1.5 min-h-10 w-full rounded-md border border-ink/20 bg-shell px-3 text-ink outline-none focus:border-ocean" />
                  </label>
                  <label className="text-sm font-semibold text-ink">
                    Price (₪)
                    <input type="number" min="0" value={d.priceIls ?? ''} placeholder={String(f.priceIls || '')} onChange={(e) => setDep('priceIls', e.target.value === '' ? '' : Number(e.target.value))} className="mt-1.5 min-h-10 w-full rounded-md border border-ink/20 bg-shell px-3 text-ink outline-none focus:border-ocean" />
                  </label>
                  <IconButton label="Remove date" onClick={() => set('departures')(f.departures.filter((_, j) => j !== i))}>{Icon.x}</IconButton>
                </div>
                {past && <p className="mt-2 text-xs text-muted">This date has passed and no longer shows on the website.</p>}
                <Err>{errors[`departures.${i}`]}</Err>
              </li>
            )
          })}
        </ul>
        <Button
          variant="ghost"
          onClick={() => set('departures')([...(f.departures || []), { date: '', status: 'open', seats: '', price: '', priceIls: '' }])}
        >
          {Icon.plus} Add a date
        </Button>
      </Section>

      <Section title="Location on the map" note="Click the map where this journey happens. Zoom in with + to place it precisely. The pin appears on the website’s Atlas once you save.">
        <LocationPicker
          value={f.coords[0] !== '' && f.coords[1] !== '' && f.coords[0] != null && f.coords[1] != null ? [Number(f.coords[0]), Number(f.coords[1])] : null}
          onChange={(ll) => set('coords')(ll)}
          others={(content?.journeys || []).filter((j) => !item || j.slug !== item.slug)}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Text label="Latitude" type="number" step="any" value={f.coords[1]} onChange={(e) => set('coords')([f.coords[0], e.target.value])} placeholder="68.15" />
          <Text label="Longitude" type="number" step="any" value={f.coords[0]} onChange={(e) => set('coords')([e.target.value, f.coords[1]])} placeholder="13.6" />
        </div>
        <Err>{errors.coords}</Err>
      </Section>

      <Section title="Photos">
        <ImageInput label="Cover photo" value={f.image} onChange={set('image')} error={errors.image} />
        <Text label="Describe the cover photo" hint="(for screen readers)" value={f.alt} onChange={set('alt')} error={errors.alt} placeholder="Jagged peaks rising over calm Arctic water" />
        <div className="grid gap-5 md:grid-cols-2">
          {[0, 1].map((i) => (
            <ImageInput
              key={i}
              compact
              label={`Gallery photo ${i + 1}`}
              value={f.gallery[i] || ''}
              onChange={(v) => {
                const g = [...f.gallery]
                g[i] = v
                set('gallery')(g)
              }}
            />
          ))}
        </div>
        <Text label="Photographer credit" hint="(optional)" value={f.credit} onChange={set('credit')} />
      </Section>

      <Section title="Itinerary">
        <Err>{errors.itinerary}</Err>
        <ol className="space-y-4">
          {f.itinerary.map((d, i) => (
            <li key={i} className="rounded-md border border-ink/10 bg-sand/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-muted">Stop {i + 1}</span>
                <span className="flex">
                  <IconButton label="Move up" disabled={i === 0} onClick={() => moveDay(i, -1)}>{Icon.up}</IconButton>
                  <IconButton label="Move down" disabled={i === f.itinerary.length - 1} onClick={() => moveDay(i, 1)}>{Icon.down}</IconButton>
                  <IconButton label="Remove stop" disabled={f.itinerary.length === 1} onClick={() => set('itinerary')(f.itinerary.filter((_, j) => j !== i))}>{Icon.x}</IconButton>
                </span>
              </div>
              <div className="grid gap-4 md:grid-cols-[8rem_1fr]">
                <Text label="Day(s)" hint="(optional)" value={d.day} onChange={(e) => setDay(i, 'day', e.target.value)} placeholder="03 – 04" />
                <Text label="Title" value={d.title} onChange={(e) => setDay(i, 'title', e.target.value)} placeholder="Reinebringen ridge" />
              </div>
              <Text className="mt-4" label="What happens" multiline value={d.text} onChange={(e) => setDay(i, 'text', e.target.value)} />
              <div className="mt-4">
                <ImageInput compact label="Photo for this stop (optional, uses the cover if empty)" value={d.image} onChange={(v) => setDay(i, 'image', v)} />
              </div>
            </li>
          ))}
        </ol>
        <Button
          variant="ghost"
          onClick={() => set('itinerary')([...f.itinerary, { day: String(f.itinerary.length + 1).padStart(2, '0'), title: '', text: '', image: '' }])}
        >
          {Icon.plus} Add a stop
        </Button>
      </Section>

      <Section title="What’s included">
        <ul className="space-y-2">
          {f.includes.map((x, i) => (
            <li key={i} className="flex items-center gap-2">
              <input
                aria-label={`Included item ${i + 1}`}
                value={x}
                onChange={(e) => set('includes')(f.includes.map((y, j) => (j === i ? e.target.value : y)))}
                className="min-h-11 flex-1 rounded-md border border-ink/20 bg-shell px-3 text-ink outline-none focus:border-ocean"
                placeholder="Airport transfers"
              />
              <IconButton label="Remove item" onClick={() => set('includes')(f.includes.filter((_, j) => j !== i))}>{Icon.x}</IconButton>
            </li>
          ))}
        </ul>
        <Button variant="ghost" onClick={() => set('includes')([...f.includes, ''])}>{Icon.plus} Add item</Button>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-5 flex items-center justify-between gap-4 border-t border-ink/10 bg-sand/95 px-5 py-4 backdrop-blur">
        <p role="alert" className="text-sm font-medium text-[#9b2c1c]">{message}</p>
        <div className="flex gap-2">
          <Button variant="quiet" onClick={cancel}>Cancel</Button>
          <Button type="submit" busy={busy}>{isNew ? 'Create journey' : 'Save changes'}</Button>
        </div>
      </div>
    </form>
  )
}
