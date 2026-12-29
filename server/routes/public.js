// Public endpoints: site content, trip planner, newsletter.
import { Router } from 'express'
import { randomBytes } from 'node:crypto'
import { db, getJourney, getSite, publicContent } from '../db.js'
import { rateLimited } from '../auth.js'
import { EMAIL, enquiryInput, line, storyInput } from '../validate.js'
import { months } from '../../src/data/options.js'
import { dayRange, monthOf, pricePerPerson, times, withBoth } from '../../src/lib/estimate.js'
import { sendWays } from '../../src/lib/whatsapp.js'
import { enquiryConfirmation, enquiryNotice, enquiryWhatsApp, ownerEmail, planWhatsApp, storyNotice, subscriberNotice, travellerEmail } from '../templates.js'

const r = Router()
const today = () => new Date().toISOString().slice(0, 10)
const newRef = (kind) => `${kind}-${Date.now().toString(36).toUpperCase()}${randomBytes(1).toString('hex').toUpperCase()}`
// Confirmations go to whatever address was typed in, so nobody can be sent more than a few a day.
const mayConfirm = (email) => !rateLimited(`confirm:${email.toLowerCase()}`, 3, 24 * 60 * 60 * 1000)

/** Email or WhatsApp: the visitor's choice, where the admin allows it. */
const channelOf = (body, site) => {
  const ways = sendWays(site.brand)
  return ways.includes(body.channel) ? body.channel : ways[0]
}

// Everything the public site renders, in display order.
r.get('/content', (_req, res) => {
  res.set('Cache-Control', 'no-cache')
  res.json({ ok: true, ...publicContent() })
})

function validatePlan(body) {
  const errors = {}
  const site = getSite()
  const { landscapes } = site.lists
  const name = line(body.name, 80)
  const email = line(body.email, 160)
  const notes = String(body.notes ?? '').trim().slice(0, 2000)
  const land = Array.isArray(body.landscapes) ? body.landscapes.filter((l) => landscapes.some((x) => x.id === l)) : []
  const found = typeof body.journey === 'string' ? getJourney(body.journey) : null
  const journey = found && withBoth(found, site.prices.ilsPerDollar)
  let month = months.includes(body.month) ? body.month : null
  const [shortest, longest] = dayRange(journey)
  let days = Number.isInteger(body.days) && body.days >= shortest && body.days <= longest ? body.days : null
  const travellers = Number.isInteger(body.travellers) && body.travellers >= 1 && body.travellers <= 12 ? body.travellers : null
  const pace = site.planner.paces.find((p) => p.id === body.pace)
  const comfort = site.planner.comforts.find((c) => c.id === body.comfort)

  // A chosen departure decides the month, the length and the price.
  let departure = null
  if (body.departure) {
    departure = journey?.departures?.find((d) => d.date === body.departure && d.date >= today() && d.status !== 'soldout') || null
    if (!departure) errors.departure = 'That date is no longer available. Please choose another.'
    else {
      month = monthOf(departure.date)
      days = journey.days
      if (departure.seats && travellers > departure.seats) errors.travellers = departure.seats === 1 ? 'Only 1 place is left on this date.' : `Only ${departure.seats} places are left on this date.`
    }
  }

  if (!name) errors.name = 'Please tell us your name.'
  if (!EMAIL.test(email)) errors.email = 'Enter a valid email address.'
  if (!land.length) errors.landscapes = 'Choose at least one landscape.'
  if (!month) errors.month = 'Choose a month.'
  if (!days) errors.days = `Length must be ${shortest} to ${longest} days.`
  if (!travellers) errors.travellers = 'Travellers must be 1 to 12.'
  if (!pace) errors.pace = 'Choose a pace.'
  if (!comfort) errors.comfort = 'Choose a comfort level.'
  if (!journey || !journey.published) errors.journey = 'Unknown journey.'
  if (Object.keys(errors).length) return { errors }

  // Recompute the estimate on the server; never trust the client's number.
  const each = pricePerPerson({ journey, days, factor: comfort.factor, departure }) || { usd: null, ils: null }
  const all = times(each, travellers)
  return {
    data: {
      name, email, notes, month, days, travellers, pace: pace.label, comfort: comfort.label, journey,
      ...(departure ? { departure: departure.date } : {}),
      landscapes: land.map((l) => landscapes.find((x) => x.id === l).label),
      perPerson: each.usd, total: all.usd, perPersonIls: each.ils, totalIls: all.ils,
      channel: channelOf(body, site),
      ref: newRef('DK'),
    },
  }
}

r.post('/plan', async (req, res) => {
  const { mailer } = req.app.locals
  if (req.body?.website) return res.json({ ok: true }) // honeypot
  if (rateLimited(`${req.ip}:plan`)) {
    return res.status(429).json({ ok: false, message: 'Too many requests. Please try again in a few minutes.' })
  }
  const { errors, data } = validatePlan(req.body || {})
  if (errors) return res.status(400).json({ ok: false, message: 'Please check the highlighted fields.', errors })

  // Keep a record so the traveller (if signed in) and the admin can see it.
  const userId = req.session?.role === 'visitor' ? req.session.user.id : null
  const { journey, ...snapshot } = data
  const link = planWhatsApp(data, getSite()) // sent by the visitor; everything is saved and emailed either way
  db.prepare('INSERT INTO requests (ref, user_id, name, email, journey_slug, journey_title, data) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    data.ref, userId, data.name, data.email, journey.slug, journey.title,
    JSON.stringify({ ...snapshot, place: journey.place, region: journey.region }),
  )

  if (!mailer.ready) {
    console.error('[mail] not configured: request saved, but no email sent. Set SMTP_* and MAIL_TO in .env, or MAIL_DRY_RUN=true')
    return res.json({ ok: true, ref: data.ref, emailed: false, ...link })
  }
  try {
    await mailer.send({ to: process.env.MAIL_TO, replyTo: { name: data.name, address: data.email }, ...ownerEmail(data) })
    let confirmed = false
    try {
      if (mayConfirm(data.email)) {
        await mailer.send({ to: data.email, replyTo: process.env.MAIL_TO, ...travellerEmail(data, getSite().emails.trip) })
        confirmed = true
      }
    } catch (err) {
      console.warn('[mail] confirmation to traveller failed:', err.message)
    }
    res.json({ ok: true, ref: data.ref, emailed: confirmed, ...link })
  } catch (err) {
    // The request is already saved, so the team will still see it in the admin panel.
    console.error('[mail] send failed:', err.message)
    res.json({ ok: true, ref: data.ref, emailed: false, ...link })
  }
})

// Flights, hotels, car hire, visa, insurance and general questions. Saved first, then emailed.
r.post('/enquiry', async (req, res) => {
  const { mailer } = req.app.locals
  if (req.body?.website) return res.json({ ok: true }) // honeypot
  if (rateLimited(`${req.ip}:enquiry`)) {
    return res.status(429).json({ ok: false, message: 'Too many requests. Please try again in a few minutes.' })
  }
  const site = getSite()
  const { errors, data } = enquiryInput(req.body || {}, site)
  if (errors) return res.status(400).json({ ok: false, message: 'Please check the highlighted fields.', errors })
  data.channel = channelOf(req.body, site)

  const { service, name, email, ...rest } = data
  const ref = newRef('EQ')
  db.prepare('INSERT INTO enquiries (ref, service, name, email, data) VALUES (?, ?, ?, ?, ?)').run(ref, service, name, email, JSON.stringify(rest))

  let emailed = false
  if (!mailer.ready) console.error('[mail] not configured: enquiry saved, but no email sent.')
  else {
    try {
      await mailer.send({ to: process.env.MAIL_TO, replyTo: { name, address: email }, ...enquiryNotice({ ...data, ref }) })
      if (mayConfirm(email)) {
        await mailer.send({ to: email, replyTo: process.env.MAIL_TO, ...enquiryConfirmation({ ...data, ref }, getSite().emails.enquiry) })
        emailed = true
      }
    } catch (err) {
      console.error('[mail] enquiry email failed:', err.message) // already saved for the admin panel
    }
  }
  res.json({ ok: true, ref, emailed, ...enquiryWhatsApp({ ...data, ref }, site) })
})

// A traveller's story. Nothing appears on the site until the admin approves it.
const MOST_WAITING = 200
r.post('/story', async (req, res) => {
  const { mailer } = req.app.locals
  if (req.body?.website) return res.json({ ok: true }) // honeypot
  if (rateLimited(`${req.ip}:story`)) {
    return res.status(429).json({ ok: false, message: 'Too many attempts. Please try again in a few minutes.' })
  }
  const { errors, data, email } = storyInput(req.body || {})
  if (errors) return res.status(400).json({ ok: false, message: 'Please check the highlighted fields.', errors })
  if (db.prepare('SELECT COUNT(*) n FROM testimonials WHERE waiting = 1').get().n >= MOST_WAITING) {
    return res.status(503).json({ ok: false, message: 'We have many stories to read just now. Please try again in a few days.' })
  }
  db.prepare('INSERT INTO testimonials (position, published, waiting, email, data) VALUES ((SELECT COALESCE(MAX(position), -1) + 1 FROM testimonials), 0, 1, ?, ?)').run(email, JSON.stringify(data))
  if (mailer.ready) {
    await mailer.send({ to: process.env.MAIL_TO, replyTo: { name: data.name, address: email }, ...storyNotice({ ...data, email }) }).catch((err) => console.error('[mail] story notice failed:', err.message))
  }
  res.json({ ok: true })
})

r.post('/subscribe', async (req, res) => {
  const { mailer } = req.app.locals
  if (req.body?.website) return res.json({ ok: true })
  if (rateLimited(`${req.ip}:subscribe`)) {
    return res.status(429).json({ ok: false, message: 'Too many attempts. Please try again in a few minutes.' })
  }
  const email = line(req.body?.email, 160)
  if (!EMAIL.test(email)) return res.status(400).json({ ok: false, message: 'Please enter a valid email address.' })
  // Saved first. The answer is the same for a new and a known address, so it reveals nothing.
  const added = db.prepare('INSERT OR IGNORE INTO subscribers (email) VALUES (?)').run(email).changes
  if (added && mailer.ready) {
    await mailer.send({ to: process.env.MAIL_TO, replyTo: email, ...subscriberNotice(email) }).catch((err) => console.error('[mail] subscribe notice failed:', err.message))
  }
  res.json({ ok: true })
})

export default r
