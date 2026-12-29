// Signed-in visitor: favourites and trip-request history.
import { Router } from 'express'
import { db, getJourney } from '../db.js'
import { requireVisitor } from '../auth.js'

const r = Router()
r.use(requireVisitor)

r.get('/favourites', (req, res) => {
  const rows = db.prepare('SELECT journey_slug FROM favourites WHERE user_id = ? ORDER BY created_at DESC').all(req.session.user.id)
  res.json({ ok: true, slugs: rows.map((x) => x.journey_slug) })
})

r.put('/favourites/:slug', (req, res) => {
  const j = getJourney(req.params.slug)
  if (!j || !j.published) return res.status(404).json({ ok: false, message: 'Journey not found.' })
  db.prepare('INSERT OR IGNORE INTO favourites (user_id, journey_slug) VALUES (?, ?)').run(req.session.user.id, j.slug)
  res.json({ ok: true })
})

r.delete('/favourites/:slug', (req, res) => {
  db.prepare('DELETE FROM favourites WHERE user_id = ? AND journey_slug = ?').run(req.session.user.id, req.params.slug)
  res.json({ ok: true })
})

r.get('/requests', (req, res) => {
  const rows = db
    .prepare('SELECT ref, journey_slug, journey_title, data, status, created_at FROM requests WHERE user_id = ? ORDER BY id DESC')
    .all(req.session.user.id)
  res.json({
    ok: true,
    requests: rows.map((x) => {
      const d = JSON.parse(x.data)
      return {
        ref: x.ref, slug: x.journey_slug, title: x.journey_title, status: x.status, createdAt: x.created_at,
        place: d.place, month: d.month, departure: d.departure, days: d.days, travellers: d.travellers, perPerson: d.perPerson, total: d.total, perPersonIls: d.perPersonIls, totalIls: d.totalIls,
      }
    }),
  })
})

export default r
