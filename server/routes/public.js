// Public endpoints: site content, trip planner, newsletter.
import { Router } from 'express'
import { db, getJourney, getSite, listExperiences, listJourneys, listTestimonials } from '../db.js'
import { rateLimited } from '../auth.js'
import { EMAIL, enquiryInput, line } from '../validate.js'
import { landscapes, months } from '../../src/data/content.js'
import { enquiryConfirmation, enquiryNotice, ownerEmail, subscriberNotice, travellerEmail } from '../templates.js'

const r = Router()
// Comfort price factors and paces come from the admin's Site content settings.
const comfortFactors = () => Object.fromEntries(getSite().planner.comforts.map((c) => [c.id, c.factor]))
const paceIds = () => getSite().planner.paces.map((p) => p.id)
const today = () => new Date().toISOString().slice(0, 10)

// Everything the public site renders, in display order.
r.get('/content', (_req, res) => {
  res.set('Cache-Control', 'no-cache')
  const now = today()
  res.json({
    ok: true,
    site: getSite(),
    journeys: listJourneys().map(({ published: _p, position: _o, ...j }) => ({
      ...j,
      departures: (j.departures || []).filter((d) => d.date >= now), // past dates drop off by themselves
    })),
    experiences: listExperiences().map(({ published: _p, position: _o, ...e }) => e),
    testimonials: listTestimonials().map(({ published: _p, position: _o, ...t }) => t),
  })
})

function validatePlan(body) {
  const errors = {}
  const name = line(body.name, 80)
  const email = line(body.email, 160)
  const notes = String(body.notes ?? '').trim().slice(0, 2000)
  const land = Array.isArray(body.landscapes) ? body.landscapes.filter((l) => landscapes.some((x) => x.id === l)) : []
  const month = months.includes(body.month) ? body.month : null
  const days = Number.isInteger(body.days) && body.days >= 5 && body.days <= 21 ? body.days : null
  const travellers = Number.isInteger(body.travellers) && body.travellers >= 1 && body.travellers <= 12 ? body.travellers : null
  const COMFORT = comfortFactors()
  const pace = paceIds().includes(body.pace) ? body.pace : null
  const comfort = body.comfort in COMFORT ? body.comfort : null
  const journey = typeof body.journey === 'string' ? getJourney(body.journey) : null

  if (!name) errors.name = 'Please tell us your name.'
  if (!EMAIL.test(email)) errors.email = 'Enter a valid email address.'
  if (!land.length) errors.landscapes = 'Choose at least one landscape.'
  if (!month) errors.month = 'Choose a month.'
  if (!days) errors.days = 'Length must be 5 to 21 days.'
  if (!travellers) errors.travellers = 'Travellers must be 1 to 12.'
  if (!pace) errors.pace = 'Choose a pace.'
  if (!comfort) errors.comfort = 'Choose a comfort level.'
  if (!journey || !journey.published) errors.journey = 'Unknown journey.'
  if (Object.keys(errors).length) return { errors }

  // Recompute the estimate on the server; never trust the client's number.
  const perPerson = Math.round((journey.rate * days * COMFORT[comfort]) / 10) * 10
  return {
    data: {
      name, email, notes, month, days, travellers, pace, comfort, journey,
      landscapes: land.map((l) => landscapes.find((x) => x.id === l).label),
      perPerson,
      total: perPerson * travellers,
      ref: `DK-${Date.now().toString(36).toUpperCase()}`,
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
  db.prepare('INSERT INTO requests (ref, user_id, name, email, journey_slug, journey_title, data) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    data.ref, userId, data.name, data.email, journey.slug, journey.title,
    JSON.stringify({ ...snapshot, place: journey.place, region: journey.region }),
  )

  if (!mailer.ready) {
    console.error('[mail] not configured: request saved, but no email sent. Set SMTP_* and MAIL_TO in .env, or MAIL_DRY_RUN=true')
    return res.json({ ok: true, ref: data.ref, emailed: false })
  }
  try {
    await mailer.send({ to: process.env.MAIL_TO, replyTo: { name: data.name, address: data.email }, ...ownerEmail(data) })
    try {
      await mailer.send({ to: data.email, replyTo: process.env.MAIL_TO, ...travellerEmail(data) })
    } catch (err) {
      console.warn('[mail] confirmation to traveller failed:', err.message)
    }
    res.json({ ok: true, ref: data.ref, emailed: true })
  } catch (err) {
    // The request is already saved, so the team will still see it in the admin panel.
    console.error('[mail] send failed:', err.message)
    res.json({ ok: true, ref: data.ref, emailed: false })
  }
})

// Flights, hotels, car hire, visa, insurance and general questions. Saved first, then emailed.
r.post('/enquiry', async (req, res) => {
  const { mailer } = req.app.locals
  if (req.body?.website) return res.json({ ok: true }) // honeypot
  if (rateLimited(`${req.ip}:enquiry`)) {
    return res.status(429).json({ ok: false, message: 'Too many requests. Please try again in a few minutes.' })
  }
  const { errors, data } = enquiryInput(req.body || {}, getSite().pages.services.items)
  if (errors) return res.status(400).json({ ok: false, message: 'Please check the highlighted fields.', errors })

  const { service, name, email, ...rest } = data
  const ref = `EQ-${Date.now().toString(36).toUpperCase()}`
  db.prepare('INSERT INTO enquiries (ref, service, name, email, data) VALUES (?, ?, ?, ?, ?)').run(ref, service, name, email, JSON.stringify(rest))

  let emailed = false
  if (!mailer.ready) console.error('[mail] not configured: enquiry saved, but no email sent.')
  else {
    try {
      await mailer.send({ to: process.env.MAIL_TO, replyTo: { name, address: email }, ...enquiryNotice({ ...data, ref }) })
      await mailer.send({ to: email, replyTo: process.env.MAIL_TO, ...enquiryConfirmation({ ...data, ref }) })
      emailed = true
    } catch (err) {
      console.error('[mail] enquiry email failed:', err.message) // already saved for the admin panel
    }
  }
  res.json({ ok: true, ref, emailed })
})

r.post('/subscribe', async (req, res) => {
  const { mailer } = req.app.locals
  if (req.body?.website) return res.json({ ok: true })
  if (rateLimited(`${req.ip}:subscribe`)) {
    return res.status(429).json({ ok: false, message: 'Too many attempts. Please try again in a few minutes.' })
  }
  const email = line(req.body?.email, 160)
  if (!EMAIL.test(email)) return res.status(400).json({ ok: false, message: 'Please enter a valid email address.' })
  if (!mailer.ready) {
    console.error('[mail] not configured: set SMTP_* and MAIL_TO in .env, or MAIL_DRY_RUN=true')
    return res.status(503).json({ ok: false, message: 'Signups are paused right now. Please try again later.' })
  }
  try {
    await mailer.send({ to: process.env.MAIL_TO, replyTo: email, ...subscriberNotice(email) })
    res.json({ ok: true })
  } catch (err) {
    console.error('[mail] subscribe notice failed:', err.message)
    res.status(502).json({ ok: false, message: 'We could not sign you up just now. Please try again.' })
  }
})

export default r
