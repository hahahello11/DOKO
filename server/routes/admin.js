// Admin-only: edit content, upload photos, manage trip requests.
import { Router } from 'express'
import multer from 'multer'
import { randomBytes } from 'node:crypto'
import { closeSync, openSync, readSync, renameSync, unlinkSync } from 'node:fs'
import path from 'node:path'
import { db, ENQUIRY_STATUSES, getSite, listExperiences, listJourneys, listTestimonials, listUpcoming, REQUEST_STATUSES, saveSite, SITE_DEFAULTS, UPLOAD_DIR } from '../db.js'
import { requireAdmin } from '../auth.js'
import { lastBackup } from '../backup.js'
import { experienceInput, journeyInput, siteInput, testimonialInput, upcomingInput } from '../validate.js'

const r = Router()
r.use(requireAdmin)

const bad = (res, errors) => res.status(400).json({ ok: false, message: 'Please fix the highlighted fields.', errors })
const notFound = (res) => res.status(404).json({ ok: false, message: 'Not found.' })
const nextPosition = (table) => (db.prepare(`SELECT COALESCE(MAX(position), -1) + 1 AS p FROM ${table}`).get().p)

r.get('/overview', (_req, res) => {
  const count = (sql, ...a) => db.prepare(sql).get(...a).n
  res.json({
    ok: true,
    journeys: count('SELECT COUNT(*) n FROM journeys'),
    published: count('SELECT COUNT(*) n FROM journeys WHERE published = 1'),
    users: count('SELECT COUNT(*) n FROM users'),
    requests: count('SELECT COUNT(*) n FROM requests'),
    newRequests: count("SELECT COUNT(*) n FROM requests WHERE status = 'received'"),
    newEnquiries: count("SELECT COUNT(*) n FROM enquiries WHERE status = 'new'"),
    waitingStories: count('SELECT COUNT(*) n FROM testimonials WHERE waiting = 1'),
    subscribers: count('SELECT COUNT(*) n FROM subscribers'),
    lastBackup: lastBackup(),
  })
})

// ---- journeys -----------------------------------------------------------------
r.get('/journeys', (_req, res) => res.json({ ok: true, items: listJourneys({ all: true }) }))

r.post('/journeys', (req, res) => {
  const v = journeyInput(req.body || {}, { lists: getSite().lists })
  if (v.errors) return bad(res, v.errors)
  if (db.prepare('SELECT 1 FROM journeys WHERE slug = ?').get(v.slug)) return bad(res, { slug: 'Another journey already uses this web address.' })
  const info = db.prepare('INSERT INTO journeys (slug, position, published, featured, data) VALUES (?, ?, ?, 0, ?)').run(
    v.slug, nextPosition('journeys'), req.body.published === false ? 0 : 1, JSON.stringify(v.data),
  )
  db.prepare('DELETE FROM slug_redirects WHERE old_slug = ?').run(v.slug) // the new tour owns this address now
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) })
})

r.put('/journeys/:id', (req, res) => {
  const cur = db.prepare('SELECT * FROM journeys WHERE id = ?').get(req.params.id)
  if (!cur) return notFound(res)
  const v = journeyInput(req.body || {}, { existingSlug: cur.slug, lists: getSite().lists })
  if (v.errors) return bad(res, v.errors)
  if (v.renamed && db.prepare('SELECT 1 FROM journeys WHERE slug = ? AND id != ?').get(v.slug, cur.id)) {
    return bad(res, { slug: 'Another journey already uses this web address.' })
  }
  db.prepare('UPDATE journeys SET slug = ?, data = ? WHERE id = ?').run(v.slug, JSON.stringify(v.data), cur.id)
  if (v.renamed) {
    // Links people already have, saved hearts and past requests all follow the new address.
    db.prepare('DELETE FROM slug_redirects WHERE old_slug = ?').run(v.slug)
    db.prepare('INSERT OR REPLACE INTO slug_redirects (old_slug, journey_id) VALUES (?, ?)').run(cur.slug, cur.id)
    db.prepare('UPDATE favourites SET journey_slug = ? WHERE journey_slug = ?').run(v.slug, cur.slug)
    db.prepare('UPDATE requests SET journey_slug = ? WHERE journey_slug = ?').run(v.slug, cur.slug)
  }
  res.json({ ok: true })
})

r.patch('/journeys/:id', (req, res) => {
  const cur = db.prepare('SELECT * FROM journeys WHERE id = ?').get(req.params.id)
  if (!cur) return notFound(res)
  if (typeof req.body?.published === 'boolean') {
    if (!req.body.published && cur.featured) return bad(res, { published: 'Pick another featured journey before hiding this one.' })
    db.prepare('UPDATE journeys SET published = ? WHERE id = ?').run(req.body.published ? 1 : 0, cur.id)
  }
  if (req.body?.featured === true) {
    db.exec('UPDATE journeys SET featured = 0')
    db.prepare('UPDATE journeys SET featured = 1, published = 1 WHERE id = ?').run(cur.id)
  }
  res.json({ ok: true })
})

r.delete('/journeys/:id', (req, res) => {
  const cur = db.prepare('SELECT * FROM journeys WHERE id = ?').get(req.params.id)
  if (!cur) return notFound(res)
  if (cur.featured) return bad(res, { featured: 'This is the featured journey. Feature another one first.' })
  db.prepare('DELETE FROM journeys WHERE id = ?').run(cur.id)
  db.prepare('DELETE FROM favourites WHERE journey_slug = ?').run(cur.slug)
  res.json({ ok: true }) // past requests keep their snapshot
})

// ---- upcoming tours, experiences & testimonials (same shape) ----------------------------------
function simpleCrud(name, table, input, list) {
  r.get(`/${name}`, (_req, res) => res.json({ ok: true, items: list({ all: true }) }))
  r.post(`/${name}`, (req, res) => {
    const v = input(req.body || {})
    if (v.errors) return bad(res, v.errors)
    const info = db.prepare(`INSERT INTO ${table} (position, published, data) VALUES (?, ?, ?)`).run(
      nextPosition(table), req.body.published === false ? 0 : 1, JSON.stringify(v.data),
    )
    res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) })
  })
  r.put(`/${name}/:id`, (req, res) => {
    const v = input(req.body || {})
    if (v.errors) return bad(res, v.errors)
    const info = db.prepare(`UPDATE ${table} SET data = ? WHERE id = ?`).run(JSON.stringify(v.data), req.params.id)
    info.changes ? res.json({ ok: true }) : notFound(res)
  })
  r.patch(`/${name}/:id`, (req, res) => {
    if (typeof req.body?.published !== 'boolean') return bad(res, { published: 'Expected true or false.' })
    const info = db.prepare(`UPDATE ${table} SET published = ? WHERE id = ?`).run(req.body.published ? 1 : 0, req.params.id)
    info.changes ? res.json({ ok: true }) : notFound(res)
  })
  r.delete(`/${name}/:id`, (req, res) => {
    const info = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id)
    info.changes ? res.json({ ok: true }) : notFound(res)
  })
}
simpleCrud('upcoming', 'upcoming', upcomingInput, listUpcoming)
simpleCrud('experiences', 'experiences', experienceInput, listExperiences)
// Approving a visitor's story publishes it and takes it off the waiting list.
r.post('/testimonials/:id/approve', (req, res) => {
  const info = db.prepare('UPDATE testimonials SET waiting = 0, published = 1 WHERE id = ?').run(req.params.id)
  info.changes ? res.json({ ok: true }) : notFound(res)
})
simpleCrud('testimonials', 'testimonials', testimonialInput, listTestimonials)

// Reorder any list: body { ids: [3, 1, 2] }
const ORDERABLE = { upcoming: 'upcoming', journeys: 'journeys', experiences: 'experiences', testimonials: 'testimonials' }
r.post('/:kind/reorder', (req, res) => {
  const table = ORDERABLE[req.params.kind]
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Number.isInteger) : []
  if (!table || !ids.length) return bad(res, { ids: 'Expected a list of ids.' })
  const upd = db.prepare(`UPDATE ${table} SET position = ? WHERE id = ?`)
  db.exec('BEGIN')
  try {
    ids.forEach((id, i) => upd.run(i, id))
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
  res.json({ ok: true })
})

// ---- photo and film uploads ---------------------------------------------------------
// Files go to disk as they arrive, never held in memory, and are kept only if their
// first bytes match an allowed type. The file's own name and declared type are ignored.
const starts = (b, bytes, at = 0) => b.subarray(at, at + bytes.length).equals(Buffer.from(bytes))
const KINDS = {
  photo: {
    mb: 8, tooBig: 'Photos must be 8 MB or smaller.', wrong: 'Use a JPG, PNG or WebP photo.', none: 'Choose a photo to upload.',
    types: [
      ['.jpg', (b) => starts(b, [0xff, 0xd8, 0xff])],
      ['.png', (b) => starts(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
      ['.webp', (b) => starts(b, 'RIFF') && starts(b, 'WEBP', 8)],
    ],
  },
  film: {
    mb: 40, tooBig: 'Films must be 40 MB or smaller. Try a shorter clip or 1080p export.', wrong: 'Use an MP4 or WebM video.', none: 'Choose a video to upload.',
    types: [
      ['.mp4', (b) => starts(b, 'ftyp', 4)],
      ['.webm', (b) => starts(b, [0x1a, 0x45, 0xdf, 0xa3])],
    ],
  },
}

function uploadRoute(url, kind) {
  const k = KINDS[kind]
  const name = () => `${Date.now().toString(36)}-${randomBytes(6).toString('hex')}`
  const receive = multer({
    storage: multer.diskStorage({ destination: UPLOAD_DIR, filename: (_req, _file, cb) => cb(null, `${name()}.part`) }),
    limits: { fileSize: k.mb * 1024 * 1024, files: 1 },
  }).single('file')
  r.post(url, (req, res) => {
    receive(req, res, (err) => {
      if (err) return res.status(400).json({ ok: false, message: err.code === 'LIMIT_FILE_SIZE' ? k.tooBig : 'Upload failed.' })
      if (!req.file) return res.status(400).json({ ok: false, message: k.none })
      const head = Buffer.alloc(16)
      const fd = openSync(req.file.path, 'r')
      readSync(fd, head, 0, 16, 0)
      closeSync(fd)
      const type = k.types.find(([, test]) => test(head))
      if (!type) {
        unlinkSync(req.file.path)
        return res.status(400).json({ ok: false, message: k.wrong })
      }
      const final = path.basename(req.file.path, '.part') + type[0]
      renameSync(req.file.path, path.join(UPLOAD_DIR, final))
      res.status(201).json({ ok: true, url: `/uploads/${final}` })
    })
  })
}
uploadRoute('/upload', 'photo')
uploadRoute('/upload-video', 'film')

// ---- site content -----------------------------------------------------------------
r.get('/site', (_req, res) => res.json({ ok: true, site: getSite(), defaults: SITE_DEFAULTS }))
r.put('/site', (req, res) => {
  const v = siteInput(req.body || {})
  if (v.errors) return bad(res, v.errors)
  saveSite(v.data)
  res.json({ ok: true, site: getSite() })
})

// ---- trip requests --------------------------------------------------------------
r.get('/requests', (_req, res) => {
  const rows = db.prepare('SELECT r.*, u.name AS account_name FROM requests r LEFT JOIN users u ON u.id = r.user_id ORDER BY r.id DESC LIMIT 500').all()
  res.json({
    ok: true,
    statuses: REQUEST_STATUSES,
    items: rows.map((x) => ({
      id: x.id, ref: x.ref, name: x.name, email: x.email, slug: x.journey_slug, title: x.journey_title,
      status: x.status, createdAt: x.created_at, hasAccount: !!x.user_id, ...JSON.parse(x.data),
    })),
  })
})

r.patch('/requests/:id', (req, res) => {
  const status = req.body?.status
  if (!REQUEST_STATUSES.includes(status)) return bad(res, { status: 'Unknown status.' })
  const info = db.prepare('UPDATE requests SET status = ? WHERE id = ?').run(status, req.params.id)
  info.changes ? res.json({ ok: true }) : notFound(res)
})

// ---- service & contact enquiries ------------------------------------------------
r.get('/enquiries', (_req, res) => {
  const rows = db.prepare('SELECT * FROM enquiries ORDER BY id DESC LIMIT 500').all()
  res.json({
    ok: true,
    statuses: ENQUIRY_STATUSES,
    items: rows.map((x) => ({ ...JSON.parse(x.data), id: x.id, ref: x.ref, service: x.service, name: x.name, email: x.email, status: x.status, createdAt: x.created_at })),
  })
})

r.patch('/enquiries/:id', (req, res) => {
  const status = req.body?.status
  if (!ENQUIRY_STATUSES.includes(status)) return bad(res, { status: 'Unknown status.' })
  const info = db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run(status, req.params.id)
  info.changes ? res.json({ ok: true }) : notFound(res)
})

// ---- newsletter -------------------------------------------------------------------
const subscribers = () => db.prepare('SELECT id, email, created_at AS createdAt FROM subscribers ORDER BY id DESC').all()
r.get('/subscribers', (_req, res) => res.json({ ok: true, items: subscribers() }))
r.get('/subscribers.csv', (_req, res) => {
  // A leading =, +, - or @ would run as a formula in a spreadsheet, so it gets an apostrophe.
  const cell = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`
  res.type('text/csv').attachment('doko-newsletter.csv').send(['Email,Signed up (UTC)', ...subscribers().map((x) => `${cell(x.email)},${cell(x.createdAt)}`)].join('\r\n'))
})
r.delete('/subscribers/:id', (req, res) => {
  const info = db.prepare('DELETE FROM subscribers WHERE id = ?').run(req.params.id)
  info.changes ? res.json({ ok: true }) : notFound(res)
})

r.post('/logout', (req, res) => {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.session.tokenHash)
  res.append('Set-Cookie', 'doko_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0')
  res.json({ ok: true })
})

export default r
