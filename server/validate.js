// Sanitisers for admin-edited content. Each returns { data } or { errors }.
import { enquiryFields, months } from '../src/data/options.js'
import { SITE_DEFAULTS } from '../src/data/site.js'
import { VISA_KINDS } from '../src/lib/visa.js'
import { waLink } from '../src/lib/whatsapp.js'

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const str = (v, max = 200) => String(v ?? '').trim().slice(0, max)
export const line = (v, max = 200) => str(v, max).replace(/[\r\n]+/g, ' ')

// An image is an Unsplash photo id, an uploaded file, or an https URL.
function imageRef(v) {
  const s = str(v, 500)
  if (/^[\w-]{6,80}$/.test(s)) return s
  if (/^\/uploads\/[\w.-]{1,120}$/.test(s)) return s
  try {
    const u = new URL(s)
    if (u.protocol === 'https:') return s
  } catch {
    /* invalid */
  }
  return null
}

/** A full https address, such as a Facebook page. */
function webLink(v) {
  try {
    return new URL(v).protocol === 'https:'
  } catch {
    return false
  }
}

/** An optional price: null when empty or 0, undefined when it is not a whole number. */
function priceIn(v) {
  if (v === null || v === undefined || v === '' || Number(v) === 0) return null
  return int(v, 1, 1_000_000) ?? undefined
}

// A video is an uploaded file (/uploads/x.mp4|webm) or an https link to an MP4/WebM.
function videoRef(v) {
  const s = str(v, 600)
  if (!s) return ''
  if (/^\/uploads\/[\w.-]{1,120}\.(mp4|webm)$/i.test(s)) return s
  try {
    const u = new URL(s)
    if (u.protocol === 'https:') return s
  } catch {
    /* invalid */
  }
  return null
}

const DEPARTURE_STATUSES = ['open', 'limited', 'soldout']

const int = (v, min, max) => {
  const n = Number(v)
  return Number.isInteger(n) && n >= min && n <= max ? n : null
}

/** `lists` holds the admin's landscapes and activities. */
export function journeyInput(body, { existingSlug, lists } = {}) {
  const e = {}
  const slug = str(body.slug, 60).toLowerCase()
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) e.slug = 'Use lowercase letters, numbers and hyphens, e.g. "lofoten-winter".'

  const req = (k, label, max = 200) => {
    const v = k === 'summary' ? str(body[k], max) : line(body[k], max)
    if (!v) e[k] = `${label} is required.`
    return v
  }
  const title = req('title', 'Title', 120)
  const place = req('place', 'Place', 60)
  const region = req('region', 'Country or region', 60)
  const kicker = req('kicker', 'Tagline', 120)
  const summary = req('summary', 'Summary', 1200)
  const level = line(body.level, 40)
  const group = line(body.group, 40)
  const priceText = line(body.priceText, 60)
  const alt = req('alt', 'Image description', 200)
  const credit = line(body.credit, 80)

  // Length and price may be left empty while they are not decided. A price of 0 counts as empty.
  const blank = (v) => v === null || v === undefined || v === ''
  const days = blank(body.days) ? null : int(body.days, 1, 60)
  if (days === null && !blank(body.days)) e.days = 'Days must be a whole number from 1 to 60.'
  if (days === null && body.departures?.length) e.days = 'Tours with dates need their length in days.'
  const price = priceIn(body.price)
  const priceIls = priceIn(body.priceIls)
  if (price === undefined) e.price = 'Price must be a whole number.'
  if (priceIls === undefined) e.priceIls = 'Price must be a whole number.'
  const rate = price ? (blank(body.rate) ? Math.round(price / (days || 7)) : int(body.rate, 0, 100_000)) : null
  if (price && rate === null) e.rate = 'Daily rate must be a whole number.'

  const lat = blank(body.coords?.[1]) ? NaN : Number(body.coords[1])
  const lng = blank(body.coords?.[0]) ? NaN : Number(body.coords[0])
  if (!(lat >= -90 && lat <= 90) || !(lng >= -180 && lng <= 180)) e.coords = 'Latitude must be -90 to 90 and longitude -180 to 180.'

  const landscape = (Array.isArray(body.landscape) ? body.landscape : []).filter((l) => lists.landscapes.some((x) => x.id === l))
  if (!landscape.length) e.landscape = 'Pick at least one landscape.'
  const ms = (Array.isArray(body.months) ? body.months : []).filter((m) => months.includes(m))
  if (!ms.length) e.months = 'Pick at least one good month.'

  const activities = (Array.isArray(body.activities) ? body.activities : []).filter((a) => lists.activities.some((x) => x.id === a))

  const image = imageRef(body.image)
  if (!image) e.image = 'Add a cover photo.'
  const gallery = (Array.isArray(body.gallery) ? body.gallery : []).map(imageRef).filter(Boolean).slice(0, 4)

  const itinerary = (Array.isArray(body.itinerary) ? body.itinerary : []).slice(0, 30).map((d) => ({
    day: line(d?.day, 20),
    title: line(d?.title, 120),
    text: str(d?.text, 800),
    image: imageRef(d?.image) || image,
  }))
  if (!itinerary.length || itinerary.some((d) => !d.title)) e.itinerary = 'Each itinerary day needs a title.'

  const includes = (Array.isArray(body.includes) ? body.includes : []).map((x) => line(x, 120)).filter(Boolean).slice(0, 20)

  // Departures: real dates set by the admin.
  const departures = []
  for (const [i, d] of (Array.isArray(body.departures) ? body.departures : []).slice(0, 40).entries()) {
    const date = str(d?.date, 10)
    const ok = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T00:00:00Z`))
    const [dPrice, dIls] = [priceIn(d?.price), priceIn(d?.priceIls)]
    const seats = d?.seats === '' || d?.seats == null ? null : int(d.seats, 0, 99)
    const status = DEPARTURE_STATUSES.includes(d?.status) ? d.status : 'open'
    if (!ok) e[`departures.${i}`] = 'Pick a date.'
    else if (dPrice === undefined || dIls === undefined) e[`departures.${i}`] = 'Price must be a whole number.'
    else if (departures.some((x) => x.date === date)) e[`departures.${i}`] = 'This date is already in the list.'
    else departures.push({ date, status: seats === 0 ? 'soldout' : status, ...(dPrice ? { price: dPrice } : {}), ...(dIls ? { priceIls: dIls } : {}), ...(seats !== null ? { seats } : {}) })
  }
  departures.sort((a, b) => a.date.localeCompare(b.date))

  if (Object.keys(e).length) return { errors: e }
  return {
    slug,
    data: {
      region, place, title, kicker, coords: [lng, lat], landscape, activities, onHome: body.onHome !== false, days, level, group, price, priceIls, priceText, rate,
      months: ms, image, alt, gallery: gallery.length ? gallery : [image], credit, summary, itinerary, includes, departures,
    },
    renamed: existingSlug && existingSlug !== slug,
  }
}

export function experienceInput(body) {
  const e = {}
  const title = line(body.title, 120)
  const text = str(body.text, 600)
  const image = imageRef(body.image)
  const alt = line(body.alt, 200)
  if (!title) e.title = 'Title is required.'
  if (!text) e.text = 'Text is required.'
  if (!image) e.image = 'Add a photo.'
  if (!alt) e.alt = 'Describe the photo for screen readers.'
  return Object.keys(e).length ? { errors: e } : { data: { title, text, image, alt } }
}

/** A dated tour. Only what every tour has is required; details left empty are not shown. */
export function upcomingInput(body) {
  const e = {}
  const lines = (v) => str(v, 3000).split(/\r?\n/).map((x) => line(x, 160)).filter(Boolean).slice(0, 20).join('\n')
  const data = {
    title: line(body.title, 80), place: line(body.place, 80), date: isoDate(body.date), until: isoDate(body.until),
    meeting: line(body.meeting, 160), priceUsd: priceIn(body.priceUsd), priceIls: priceIn(body.priceIls), price: line(body.price, 60), seats: line(body.seats, 60), text: str(body.text, 600),
    includes: lines(body.includes), bring: lines(body.bring), image: imageRef(body.image), alt: line(body.alt, 200),
  }
  if (!data.title) e.title = 'Title is required.'
  if (!data.date) e.date = 'Pick the date of the tour.'
  for (const k of ['priceUsd', 'priceIls']) if (data[k] === undefined) e[k] = 'Price must be a whole number.'
  if (str(body.until, 10) && !data.until) e.until = 'Pick a date.'
  else if (data.until && data.until < data.date) e.until = 'This is before the first day.'
  if (!data.image) e.image = 'Add a photo.'
  if (!data.alt) e.alt = 'Describe the photo for screen readers.'
  return Object.keys(e).length ? { errors: e } : { data }
}

export function testimonialInput(body) {
  const e = {}
  const quote = str(body.quote, 600)
  const name = line(body.name, 80)
  const trip = line(body.trip, 80)
  if (!quote) e.quote = 'Quote is required.'
  if (!name) e.name = 'Name is required.'
  if (!trip) e.trip = 'Trip is required, e.g. "Khumbu, April".'
  return Object.keys(e).length ? { errors: e } : { data: { quote, name, trip } }
}

/** A story sent in by a visitor. Shorter than the admin's own, so it reads well at display size. */
const STORY_MAX = 400
export function storyInput(body) {
  const e = {}
  const quote = line(body.quote, 5000)
  const name = line(body.name, 80)
  const trip = line(body.trip, 80)
  const email = line(body.email, 160)
  if (!quote) e.quote = 'Write a few words about your trip.'
  else if (quote.length > STORY_MAX) e.quote = `Please keep it to ${STORY_MAX} characters.`
  if (!name) e.name = 'Please tell us your name.'
  if (!trip) e.trip = 'Which trip was it?'
  if (!EMAIL.test(email)) e.email = 'Enter a valid email address.'
  return Object.keys(e).length ? { errors: e } : { data: { quote, name, trip }, email }
}

const isoDate = (v) => {
  const s = str(v, 10)
  const t = Date.parse(`${s}T00:00:00Z`)
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(t) && new Date(t).toISOString().startsWith(s) ? s : ''
}

/** Service and contact enquiries, worded with the admin's service names and form labels. */
export function enquiryInput(body, site) {
  const services = site.pages.services.items
  const e = {}
  const service = line(body.service, 20)
  const label = service === 'general' ? site.words.enquiry.general : services.find((s) => s.id === service)?.label
  if (!label) return { errors: { service: 'Choose what you need help with.' } }
  const fields = { ...Object.fromEntries(enquiryFields[service].asks.map((k) => [k, site.forms[service][k]])), required: enquiryFields[service].required }
  const needs = (k) => fields.required.includes(k)

  const name = line(body.name, 80)
  const email = line(body.email, 160)
  const phone = line(body.phone, 40)
  const message = str(body.message, 2000)
  if (!name) e.name = 'Please tell us your name.'
  if (!EMAIL.test(email)) e.email = 'Enter a valid email address.'
  if (needs('message') && !message) e.message = 'Write a short message.'

  const answers = []
  for (const k of ['from', 'to']) {
    if (!fields[k]) continue
    const v = line(body[k], 100)
    if (needs(k) && !v) e[k] = `${fields[k]} is required.`
    if (v) answers.push([fields[k], v])
  }
  if (fields.purpose) {
    const reason = site.lists.purposes.find((p) => p.id === body.purpose)
    if (reason) answers.push([fields.purpose, reason.label])
  }
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10) // leeway for time zones
  const dates = {}
  for (const k of ['start', 'end']) {
    if (!fields[k]) continue
    const raw = str(body[k], 10)
    dates[k] = isoDate(raw)
    if (raw ? !dates[k] : needs(k)) e[k] = 'Pick a date.'
    else if (dates[k] && dates[k] < yesterday) e[k] = 'Pick a date in the future.'
    if (dates[k]) answers.push([fields[k], dates[k]])
  }
  if (!e.end && dates.start && dates.end && dates.end < dates.start) e.end = 'This is before the first date.'
  if (fields.travellers) {
    const n = int(body.travellers, 1, 50)
    if (n === null) e.travellers = 'Enter a number from 1 to 50.'
    else answers.push([fields.travellers, String(n)])
  }
  return Object.keys(e).length ? { errors: e } : { data: { service, label, name, email, phone, message, answers } }
}

// ---- Site content (admin "Site content" tab) -----------------------------------
// Walks the defaults: only known fields are kept, each cleaned by type.
const LONG = new Set(['papers', 'about', 'description', 'subtitle', 'text', 'intro', 'depositNote', 'noDates', 'body'])
const IMAGE_KEYS = new Set(['poster', 'photo'])

// Wording that would leave a gap if blank goes back to its original.
const REFILL = /^(words|forms|emails)\.|^brand\.(short|loaderName)$/
const REQUIRED = { 'brand.name': 'The business needs a name.', 'seo.title': 'The page needs a title.' }
const slugOf = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)

export function siteInput(body) {
  const errors = {}
  const clean = (input, base, at) => {
    const out = {}
    for (const [k, def] of Object.entries(base)) {
      const v = input?.[k]
      const key = at ? `${at}.${k}` : k
      if (k === 'clips') out[k] = clips(v, key)
      else if (k === 'countries') out[k] = [...new Set(String(v ?? def).slice(0, 20000).split(/\r?\n/).map((x) => line(x, 60)).filter(Boolean))].join('\n') || def
      else if (k === 'steps') out[k] = (Array.isArray(v) ? v : def).slice(0, 8).map((x) => ({ title: line(x?.title, 80), text: str(x?.text, 400) })).filter((x) => x.title)
      else if (k === 'photos') out[k] = photos(Array.isArray(v) ? v : def, key)
      else if (k === 'rules') out[k] = visaRules(Array.isArray(v) ? v : def, key)
      else if (k === 'questions') out[k] = (Array.isArray(v) ? v : def).slice(0, 60).map((x) => ({ q: line(x?.q, 200), a: str(x?.a, 1500) })).filter((x) => x.q && x.a)
      else if (at === 'lists') out[k] = choices(v, key)
      else if (k === 'items') out[k] = services(v, def)
      else if (k === 'offices' && Array.isArray(def)) out[k] = offices(v, key)
      else if (k === 'paces' || k === 'comforts') out[k] = options(v, def, key)
      else if (k === 'look') out[k] = ['lemon', 'raspberry'].includes(v) ? v : def
      else if (k === 'contactBy') out[k] = ['choose', 'email', 'whatsapp'].includes(v) ? v : def
      else if (k === 'whatsapp' && at === 'brand') {
        out[k] = line(v, 30)
        if (out[k] && !waLink(out[k])) errors[key] = 'Start with the country code, such as +972 52 123 4567.'
      } else if (key === 'prices.ilsPerDollar') {
        const n = Number(v || 0)
        if (n !== 0 && !(n >= 0.5 && n <= 20)) errors[key] = 'Write how many shekels one dollar buys, such as 3.5.'
        out[k] = Math.round(n * 10000) / 10000 || 0
      } else if (key === 'seo.google' || key === 'seo.bing') {
        // The code alone, or the whole tag as Google and Bing give it.
        const code = str(v, 400).match(/content=["']([^"']+)["']/)?.[1] ?? str(v, 400)
        out[k] = code.trim()
        if (out[k] && !/^[\w-]{10,100}$/.test(out[k])) errors[key] = 'Paste the code, or the whole <meta …> tag, exactly as it was given to you.'
      } else if (key === 'seo.tour') {
        out[k] = line(v, 120) || def
      } else if (key === 'brand.facebook') {
        out[k] = str(v, 300)
        if (out[k] && !webLink(out[k])) errors[key] = 'Paste the full address of the page, starting with https://'
      } else if (def && typeof def === 'object' && !Array.isArray(def)) out[k] = clean(v, def, key)
      else if (typeof def === 'boolean') out[k] = typeof v === 'boolean' ? v : def
      else if (typeof def === 'number') {
        const n = Number(v)
        out[k] = Number.isFinite(n) ? Math.min(30, Math.max(3, Math.round(n))) : def
      } else if (REFILL.test(key)) {
        out[k] = (def.length > 60 ? str(v, 1500) : line(v, 200)) || def
      } else if (IMAGE_KEYS.has(k)) {
        const ref = imageRef(v)
        if (!ref) errors[key] = 'Add a photo (upload, Unsplash ID or https link).'
        out[k] = ref || def
      } else if (k === 'email') {
        const m = line(v, 160)
        if (m && !EMAIL.test(m)) errors[key] = 'Enter a valid email address.'
        out[k] = m
      } else {
        // Headings keep a leading/trailing space or line break deliberately.
        const raw = String(v ?? '').slice(0, k === 'body' ? 20000 : LONG.has(k) ? 1500 : 200)
        out[k] = ['before', 'after'].includes(k) ? raw.replace(/\r/g, '') : LONG.has(k) ? raw.trim() : raw.trim().replace(/[\r\n]+/g, ' ')
        if (REQUIRED[key] && !out[k]) errors[key] = REQUIRED[key]
      }
    }
    return out
  }
  const clips = (v, key) => {
    const list = (Array.isArray(v) ? v : []).slice(0, 6).map((c, i) => {
      const video = videoRef(c?.video)
      const small = videoRef(c?.small)
      if (!video) errors[`${key}.${i}`] = 'Each film needs a video (upload or https link).'
      if (small === null) errors[`${key}.${i}`] = 'The phone version must be an upload or https link.'
      return { label: line(c?.label, 40), caption: line(c?.caption, 80), video: video || '', small: small || '', bright: !!c?.bright, credit: line(c?.credit, 80) }
    })
    if (!list.length) errors[key] = 'Keep at least one background film.'
    return list
  }
  // The photos in "Recent tours". An empty row is dropped; a started one must be finished.
  const photos = (v, key) =>
    v.slice(0, 40).flatMap((x, i) => {
      const o = { image: str(x?.image, 500), alt: line(x?.alt, 200), place: line(x?.place, 60), when: line(x?.when, 40), text: str(x?.text, 200) }
      if (!Object.values(o).some(Boolean)) return []
      if (!imageRef(o.image)) errors[`${key}.${i}.image`] = 'Add a photo (upload, Unsplash ID or https link).'
      if (!o.place) errors[`${key}.${i}.place`] = 'Where was it taken?'
      if (!o.alt) errors[`${key}.${i}.alt`] = 'Describe the photo for screen readers.'
      return [o]
    })
  // Visa answers. Two for the same trip would contradict each other.
  const visaRules = (v, key) => {
    const seen = new Set()
    return v.slice(0, 300).flatMap((x, i) => {
      const o = { from: line(x?.from, 60), to: line(x?.to, 60), purpose: line(x?.purpose, 40) }
      if (!o.from && !o.to) return []
      if (!o.from) errors[`${key}.${i}.from`] = 'Which passport is this for?'
      if (!o.to) errors[`${key}.${i}.to`] = 'Which country is this for?'
      const trip = Object.values(o).join('|').toLowerCase()
      if (seen.has(trip)) errors[`${key}.${i}.to`] = 'This trip is already in the list.'
      seen.add(trip)
      const kind = VISA_KINDS.includes(x?.kind) ? x.kind : ''
      if (x?.confirmed && !kind) errors[`${key}.${i}.kind`] = 'Choose an answer before you confirm it.'
      return [{ ...o, kind, stay: line(x?.stay, 80), time: line(x?.time, 80), fee: line(x?.fee, 80), papers: str(x?.papers, 1500), note: str(x?.note, 400), checked: isoDate(x?.checked), confirmed: x?.confirmed === true }]
    })
  }
  // Services keep their ids: the enquiry form's questions depend on them.
  const services = (v, def) =>
    def.map((d) => {
      const x = (Array.isArray(v) ? v : []).find((o) => o?.id === d.id) || {}
      return { id: d.id, label: line(x.label, 40) || d.label, text: str(x.text, 300) }
    })
  // Exactly one office is the main one: the one chosen, or else the first.
  const offices = (v, key) => {
    const list = (Array.isArray(v) ? v : []).slice(0, 12).flatMap((x, i) => {
      const o = { country: line(x?.country, 60), city: line(x?.city, 60), name: line(x?.name, 80), phone: line(x?.phone, 40), address: line(x?.address, 200), email: line(x?.email, 160) }
      if (!Object.values(o).some(Boolean)) return []
      if (!o.country && !o.city) errors[`${key}.${i}.country`] = 'Name the country or the town.'
      if (o.email && !EMAIL.test(o.email)) errors[`${key}.${i}.email`] = 'Enter a valid email address.'
      return [{ ...o, main: x.main === true }]
    })
    const main = Math.max(0, list.findIndex((o) => o.main))
    return list.map((o, i) => ({ ...o, main: i === main }))
  }
  // Planner options keep their ids (the planner and saved requests use them); labels and prices are editable.
  const options = (v, def, key) =>
    def.map((d) => {
      const x = (Array.isArray(v) ? v : []).find((o) => o?.id === d.id) || {}
      const o = { id: d.id, label: line(x.label, 30) || d.label, hint: line(x.hint, 60) }
      if ('factor' in d) {
        const f = Number(x.factor)
        if (!(f >= 0.3 && f <= 5)) errors[`${key}.${d.id}`] = 'Price factor must be between 0.3 and 5.'
        o.factor = f >= 0.3 && f <= 5 ? Math.round(f * 100) / 100 : d.factor
      }
      return o
    })
  // Landscapes and activities: ids stay fixed once made, because tours are tagged with them.
  const choices = (v, key) => {
    const list = []
    for (const x of (Array.isArray(v) ? v : []).slice(0, 20)) {
      const label = line(x?.label, 40)
      if (!label) continue
      let id = /^[a-z0-9-]{1,40}$/.test(x.id || '') ? x.id : slugOf(label) || `choice-${list.length + 1}`
      while (list.some((y) => y.id === id)) id += '-2'
      list.push({ id, label })
    }
    if (!list.length) errors[key] = 'Keep at least one.'
    return list
  }
  const data = clean(body, SITE_DEFAULTS, '')
  return Object.keys(errors).length ? { errors } : { data }
}
