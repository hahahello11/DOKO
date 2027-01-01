// SQLite storage (Node's built-in node:sqlite, no native add-ons).
import { DatabaseSync } from 'node:sqlite'
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { journeys as seedJourneys, launchActivities, experiences as seedExperiences, testimonials as seedTestimonials } from '../src/data/content.js'
import { moreJourneys } from '../src/data/more-journeys.js'
import { newJourneys } from '../src/data/new-journeys.js'
import { abroad, firstUpcoming, inIsrael, KEPT } from '../src/data/our-tours.js'
import { SITE_DEFAULTS, mergeSite } from '../src/data/site.js'
import { bothPrices, withBoth } from '../src/lib/estimate.js'
import { publicRules } from '../src/lib/visa.js'

const here = path.dirname(fileURLToPath(import.meta.url))
// DATA_DIR moves the database, uploads and backups together. Tests always set it.
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(here, 'data'))
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
export const BACKUP_DIR = path.join(DATA_DIR, 'backups')
mkdirSync(UPLOAD_DIR, { recursive: true })
mkdirSync(BACKUP_DIR, { recursive: true })

const DB_FILE = process.env.DB_PATH || path.join(DATA_DIR, 'doko.db')
const existed = existsSync(DB_FILE)
export const db = new DatabaseSync(DB_FILE)
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;')

/** Writes a complete copy of the database, safe while the site is running. */
export function backupTo(name) {
  const file = path.join(BACKUP_DIR, name)
  db.prepare('VACUUM INTO ?').run(file)
  return file
}

// Raise this when tables or stored data change: existing databases are copied first.
const SCHEMA = 10
const version = existed ? db.prepare('PRAGMA user_version').get().user_version : SCHEMA
if (version < SCHEMA) {
  backupTo(`before-upgrade-${new Date().toISOString().replace(/[:.]/g, '-')}.db`)
}

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER,              -- NULL for the admin session
  role TEXT NOT NULL CHECK (role IN ('visitor','admin')),
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS favourites (
  user_id INTEGER NOT NULL,
  journey_slug TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, journey_slug),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS requests (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  user_id INTEGER,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  journey_slug TEXT NOT NULL,
  journey_title TEXT NOT NULL,
  data TEXT NOT NULL,           -- JSON snapshot of the request
  status TEXT NOT NULL DEFAULT 'received',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS journeys (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  position INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  featured INTEGER NOT NULL DEFAULT 0,
  data TEXT NOT NULL            -- JSON: title, place, region, itinerary, etc.
);
CREATE TABLE IF NOT EXISTS experiences (
  id INTEGER PRIMARY KEY,
  position INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS testimonials (
  id INTEGER PRIMARY KEY,
  position INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL,
  waiting INTEGER NOT NULL DEFAULT 0, -- 1 = sent in by a visitor, not yet approved
  email TEXT NOT NULL DEFAULT ''      -- the sender's address, for the admin only
);
CREATE TABLE IF NOT EXISTS upcoming (
  id INTEGER PRIMARY KEY,
  position INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL            -- JSON: title, date, price, what is included, photo
);
CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  service TEXT NOT NULL,        -- flights, hotels, car, visa, insurance or general
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  data TEXT NOT NULL,           -- JSON: label, phone, message and the answers for that service
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS slug_redirects (
  old_slug TEXT PRIMARY KEY,    -- a tour's earlier web address
  journey_id INTEGER NOT NULL,
  FOREIGN KEY (journey_id) REFERENCES journeys(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  data TEXT NOT NULL,           -- JSON
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`)

if (!db.prepare("SELECT 1 FROM pragma_table_info('testimonials') WHERE name = 'waiting'").get()) {
  db.exec("ALTER TABLE testimonials ADD COLUMN waiting INTEGER NOT NULL DEFAULT 0; ALTER TABLE testimonials ADD COLUMN email TEXT NOT NULL DEFAULT ''")
}

export const REQUEST_STATUSES = ['received', 'itinerary sent', 'booked', 'closed']
export const ENQUIRY_STATUSES = ['new', 'replied', 'closed']

// First run: copy the launch content into the database so the client can edit it.
function seed() {
  const has = db.prepare('SELECT COUNT(*) AS n FROM journeys').get().n
  if (has) return
  const insJ = db.prepare('INSERT INTO journeys (slug, position, published, featured, data) VALUES (?, ?, 1, ?, ?)')
  seedJourneys.forEach((j, i) => {
    const { slug, ...data } = j
    insJ.run(slug, i, i === 0 ? 1 : 0, JSON.stringify(data))
  })
  const insE = db.prepare('INSERT INTO experiences (position, data) VALUES (?, ?)')
  seedExperiences.forEach(({ n: _n, ...e }, i) => insE.run(i, JSON.stringify(e)))
  const insT = db.prepare('INSERT INTO testimonials (position, data) VALUES (?, ?)')
  seedTestimonials.forEach(({ initials: _i, ...t }, i) => insT.run(i, JSON.stringify(t)))
  console.log('[db] seeded launch content')
}
seed()

// One-time: databases created before the Tours page get the newer journeys and
// activity tags. Runs once, so journeys the admin deletes afterwards stay deleted.
function addMoreJourneys() {
  if (db.prepare("SELECT 1 FROM settings WHERE key = 'more-journeys'").get()) return
  db.exec('BEGIN')
  try {
    let position = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS p FROM journeys').get().p
    const ins = db.prepare('INSERT OR IGNORE INTO journeys (slug, position, published, featured, data) VALUES (?, ?, 1, 0, ?)')
    for (const { slug, ...data } of moreJourneys) ins.run(slug, position++, JSON.stringify(data))
    for (const r of db.prepare('SELECT id, slug, data FROM journeys').all()) {
      const data = JSON.parse(r.data)
      if (Array.isArray(data.activities)) continue
      data.activities = launchActivities[r.slug] || []
      db.prepare('UPDATE journeys SET data = ? WHERE id = ?').run(JSON.stringify(data), r.id)
    }
    db.prepare("INSERT INTO settings (key, data) VALUES ('more-journeys', 'true')").run()
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
addMoreJourneys()

// One-time: tours in Israel, the UK and Europe, first in the list and live.
function addNewJourneys() {
  if (db.prepare("SELECT 1 FROM settings WHERE key = 'new-journeys'").get()) return
  db.exec('BEGIN')
  try {
    db.prepare('UPDATE journeys SET position = position + ?').run(newJourneys.length)
    const ins = db.prepare('INSERT OR IGNORE INTO journeys (slug, position, published, featured, data) VALUES (?, ?, 1, 0, ?)')
    newJourneys.forEach(({ slug, ...data }, i) => ins.run(slug, i, JSON.stringify(data)))
    // The earlier tours in Europe follow, then the rest of the world, each group in the order it had.
    const europe = ['Iceland', 'Norway', 'Italy', 'Spain', 'Greece', 'Switzerland', 'United Kingdom', 'France', 'Portugal', 'Ireland', 'Austria', 'Germany', 'Croatia']
    const earlier = db.prepare('SELECT id, slug, data FROM journeys ORDER BY position, id').all().filter((r) => !newJourneys.some((j) => j.slug === r.slug))
    const inEurope = (r) => europe.includes(JSON.parse(r.data).region)
    const place = db.prepare('UPDATE journeys SET position = ? WHERE id = ?')
    ;[...earlier.filter(inEurope), ...earlier.filter((r) => !inEurope(r))].forEach((r, i) => place.run(newJourneys.length + i, r.id))
    db.prepare("INSERT INTO settings (key, data) VALUES ('new-journeys', 'true')").run()
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
addNewJourneys()

// One-time: the first upcoming tours. Once deleted in the admin, they stay deleted.
if (!db.prepare("SELECT 1 FROM settings WHERE key = 'first-upcoming'").get()) {
  firstUpcoming.forEach((t, i) => db.prepare('INSERT INTO upcoming (position, data) VALUES (?, ?)').run(i, JSON.stringify(t)))
  db.prepare("INSERT INTO settings (key, data) VALUES ('first-upcoming', 'true')").run()
}

// One-time: journeys from before real departure dates get their previous
// auto-generated dates stored, so the admin can edit them from there.
function suggestDepartures(j) {
  const monthIdx = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 }
  const now = new Date()
  return (j.months || []).slice(0, 4).map((m, i) => {
    let y = now.getFullYear()
    if (monthIdx[m] <= now.getMonth()) y += 1
    const d = new Date(Date.UTC(y, monthIdx[m], 4 + i * 5))
    const seats = [3, 6, 1, 8][i % 4]
    return { date: d.toISOString().slice(0, 10), price: j.price + (i === 1 ? 240 : 0), status: seats <= 2 ? 'limited' : 'open', seats }
  }).sort((a, b) => a.date.localeCompare(b.date))
}
for (const r of db.prepare('SELECT id, data FROM journeys').all()) {
  const data = JSON.parse(r.data)
  if (Array.isArray(data.departures)) continue
  data.departures = suggestDepartures(data)
  db.prepare('UPDATE journeys SET data = ? WHERE id = ?').run(JSON.stringify(data), r.id)
}

// One-time: DOKO's own tours come first. The sample tours are hidden, not deleted, except three in Israel, which
// lose the prices and dates that were made up. Tours the admin added, and prices the admin changed, stay as they are.
function addOurTours() {
  if (db.prepare("SELECT 1 FROM settings WHERE key = 'our-tours'").get()) return
  const samples = [...newJourneys, ...seedJourneys, ...moreJourneys]
  const update = db.prepare('UPDATE journeys SET position = ?, published = ?, featured = 0, data = ? WHERE id = ?')
  db.exec('BEGIN')
  try {
    const rows = db.prepare('SELECT * FROM journeys ORDER BY position, id').all()
    const kept = rows.filter((r) => KEPT.includes(r.slug))
    const rest = rows.filter((r) => !KEPT.includes(r.slug))
    const ins = db.prepare('INSERT OR IGNORE INTO journeys (slug, position, published, featured, data) VALUES (?, ?, 1, ?, ?)')
    const add = (list, from) => list.forEach(({ slug, ...data }, i) => ins.run(slug, from + i, slug === inIsrael[0].slug ? 1 : 0, JSON.stringify(data)))
    add(inIsrael, 0)
    kept.forEach((r, i) => {
      const data = JSON.parse(r.data)
      if (data.price === samples.find((s) => s.slug === r.slug).price) Object.assign(data, { price: null, rate: null, departures: [] })
      update.run(inIsrael.length + i, r.published, JSON.stringify(data), r.id)
    })
    add(abroad, inIsrael.length + kept.length)
    const after = inIsrael.length + kept.length + abroad.length
    rest.forEach((r, i) => update.run(after + i, samples.some((s) => s.slug === r.slug) ? 0 : r.published, r.data, r.id))
    db.prepare("INSERT INTO settings (key, data) VALUES ('our-tours', 'true')").run()
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
addOurTours()

// One-time: the slides became quicker. Only the old standard timings change; the admin's own stay.
if (version < 3) {
  const row = db.prepare("SELECT data FROM settings WHERE key = 'site'").get()
  const saved = row && JSON.parse(row.data)
  const { destinations, testimonials } = saved?.sections || {}
  if (destinations?.seconds === 5) destinations.seconds = 3
  if (testimonials?.seconds === 8) testimonials.seconds = 5
  if (saved) db.prepare("UPDATE settings SET data = ? WHERE key = 'site'").run(JSON.stringify(saved))
}

// One-time: two launch sentences were out of date, and one gave a founding year that was never right.
// A sentence the admin rewrote stays as it is.
if (version < 4) {
  const row = db.prepare("SELECT data FROM settings WHERE key = 'site'").get()
  const saved = row && JSON.parse(row.data)
  const { brand } = saved || {}
  const places = saved?.sections?.destinations
  if (brand) delete brand.since
  if (brand?.about) brand.about = brand.about.replace('Small-group journeys since 2009, led by', 'Small-group journeys, led by')
  if (places?.intro) places.intro = places.intro.replace('Scroll along the strip and pick one to see its journey.', 'Pick one to see its journey.')
  if (saved) db.prepare("UPDATE settings SET data = ? WHERE key = 'site'").run(JSON.stringify(saved))
}

// One-time: the made-up contact details and two sentences about hidden tours give way to the real ones.
// Anything the admin has written stays.
if (version < 5) {
  const row = db.prepare("SELECT data FROM settings WHERE key = 'site'").get()
  const saved = row && JSON.parse(row.data)
  const swap = (at, key, old, now) => at?.[key] === old && (at[key] = now)
  const { brand, seo, sections, booking, pages } = saved || {}
  const real = SITE_DEFAULTS.brand
  swap(brand, 'email', 'hello@doko.travel', real.email)
  swap(brand, 'phone', '+977 1 555 0199', real.phone)
  swap(brand, 'offices', 'Kathmandu · Lisbon', real.offices)
  swap(brand, 'hours', 'Monday to Friday, 9:00 to 17:30', real.hours)
  swap(brand, 'whatsapp', '', real.whatsapp)
  swap(seo, 'description', 'Slow, small-group journeys to the Himalaya, Patagonia, Iceland, Kyoto, the Sahara and beyond. Plan your next adventure with DOKO Tours & Travels.', SITE_DEFAULTS.seo.description)
  for (const end of ['Pick one to see its journey.', 'Scroll along the strip and pick one to see its journey.']) {
    swap(sections?.destinations, 'intro', `From the high Khumbu to the Namib, these are the places we have walked for years. ${end}`, SITE_DEFAULTS.sections.destinations.intro)
  }
  swap(sections?.atlas, 'intro', 'Select a pin, or tab through them, to see what is waiting there. The gold line traces every route we run{route}.', SITE_DEFAULTS.sections.atlas.intro)
  swap(booking, 'depositNote', 'A $500 deposit holds your place, refundable up to 60 days before departure.', '')
  if (pages?.contact?.offices?.map((o) => o.city).join() === 'Kathmandu,Lisbon') pages.contact.offices = SITE_DEFAULTS.pages.contact.offices
  if (saved) db.prepare("UPDATE settings SET data = ? WHERE key = 'site'").run(JSON.stringify(saved))
}

// One-time: the single Tel Aviv office gives way to the three real ones, unless the admin changed it.
if (version < 6) {
  const row = db.prepare("SELECT data FROM settings WHERE key = 'site'").get()
  const saved = row && JSON.parse(row.data)
  const contact = saved?.pages?.contact
  const [only, ...more] = contact?.offices || []
  if (only && !more.length && only.city === 'Tel Aviv' && only.address === 'Yessod HaMa’ala 27' && only.phone === '+972 53-591-9702' && !only.email) {
    contact.offices = SITE_DEFAULTS.pages.contact.offices
    if (saved.brand?.offices === 'Tel Aviv') saved.brand.offices = ''
    db.prepare("UPDATE settings SET data = ? WHERE key = 'site'").run(JSON.stringify(saved))
  }
}

// One-time: Mount Hermon's price was written in words. As a number it can be shown in dollars too.
if (version < 7) {
  const words = '350 NIS per person'
  for (const [table, key] of [['journeys', 'priceText'], ['upcoming', 'price']]) {
    for (const r of db.prepare(`SELECT id, data FROM ${table}`).all()) {
      const data = JSON.parse(r.data)
      if (data[key] !== words || (table === 'journeys' && data.price)) continue
      db.prepare(`UPDATE ${table} SET data = ? WHERE id = ?`).run(JSON.stringify({ ...data, priceIls: 350, [key]: '' }), r.id)
    }
  }
}

// One-time: the brand is "Tours & Travel", without the last s. Everything else in the saved wording stays.
if (version < 8) {
  const row = db.prepare("SELECT data FROM settings WHERE key = 'site'").get()
  const renamed = row?.data.replace(/(Tours & Travel)s\b/gi, '$1')
  if (row && renamed !== row.data) db.prepare("UPDATE settings SET data = ? WHERE key = 'site'").run(renamed)
}

// One-time: the company's own address replaces its Gmail one, unless the admin wrote another.
if (version < 9) {
  const row = db.prepare("SELECT data FROM settings WHERE key = 'site'").get()
  const saved = row && JSON.parse(row.data)
  if (saved?.brand?.email === 'dokotourtravel@gmail.com') {
    saved.brand.email = SITE_DEFAULTS.brand.email
    db.prepare("UPDATE settings SET data = ? WHERE key = 'site'").run(JSON.stringify(saved))
  }
}

// One-time: the home page's title in search results now says what the company does, unless the admin wrote another.
if (version < 10) {
  const row = db.prepare("SELECT data FROM settings WHERE key = 'site'").get()
  const saved = row && JSON.parse(row.data)
  if (saved?.seo?.title === 'DOKO Tours & Travel: Go where the map goes quiet') {
    saved.seo.title = SITE_DEFAULTS.seo.title
    db.prepare("UPDATE settings SET data = ? WHERE key = 'site'").run(JSON.stringify(saved))
  }
}

db.exec(`PRAGMA user_version = ${SCHEMA}`)

// ---- site settings (Site content tab) -------------------------------------------
export function getSite() {
  const row = db.prepare("SELECT data FROM settings WHERE key = 'site'").get()
  return mergeSite(row ? JSON.parse(row.data) : null)
}
export function saveSite(site) {
  db.prepare(
    "INSERT INTO settings (key, data, updated_at) VALUES ('site', ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
  ).run(JSON.stringify(site))
}
export { SITE_DEFAULTS }

// ---- content readers ----------------------------------------------------------
const parseJourney = (r) => ({ id: r.id, slug: r.slug, position: r.position, published: !!r.published, featured: !!r.featured, ...JSON.parse(r.data) })
const parseRow = (r) => ({ id: r.id, position: r.position, published: !!r.published, ...JSON.parse(r.data) })

export function listJourneys({ all = false } = {}) {
  const rows = db.prepare(`SELECT * FROM journeys ${all ? '' : 'WHERE published = 1'} ORDER BY position, id`).all()
  return rows.map(parseJourney)
}
export const getJourney = (slug) => {
  const r = db.prepare('SELECT * FROM journeys WHERE slug = ?').get(slug)
  return r ? parseJourney(r) : null
}
/** Earlier tour addresses, each pointing at the live tour's address today. */
const listRedirects = () =>
  Object.fromEntries(
    db.prepare('SELECT r.old_slug, j.slug FROM slug_redirects r JOIN journeys j ON j.id = r.journey_id WHERE j.published = 1').all().map((r) => [r.old_slug, r.slug]),
  )

/** Everything the public site shows, in display order. Past departures and tours drop off by themselves. */
export function publicContent() {
  const now = new Date().toISOString().slice(0, 10)
  const site = getSite()
  const tidy = ({ published: _p, position: _o, ...x }) => x
  const perDollar = site.prices.ilsPerDollar
  const priced = (t) => {
    const { usd, ils } = bothPrices({ usd: t.priceUsd, ils: t.priceIls }, perDollar)
    return { ...t, priceUsd: usd, priceIls: ils }
  }
  return {
    site: { ...site, visa: { ...site.visa, rules: publicRules(site.visa.rules) } }, // unconfirmed answers stay in the admin
    journeys: listJourneys().map((j) => withBoth({ ...tidy(j), departures: (j.departures || []).filter((d) => d.date >= now) }, perDollar)),
    upcoming: listUpcoming().filter((t) => t.date >= now).map((t) => priced(tidy(t))),
    experiences: listExperiences().map(tidy),
    testimonials: listTestimonials().map(tidy),
    redirects: listRedirects(),
  }
}
export const listUpcoming = ({ all = false } = {}) =>
  db.prepare(`SELECT * FROM upcoming ${all ? '' : 'WHERE published = 1'} ORDER BY position, id`).all().map(parseRow)
export const listExperiences = ({ all = false } = {}) =>
  db.prepare(`SELECT * FROM experiences ${all ? '' : 'WHERE published = 1'} ORDER BY position, id`).all().map(parseRow)
/** For the admin (`all`), stories waiting for approval come first, with the sender's address. */
export const listTestimonials = ({ all = false } = {}) =>
  all
    ? db.prepare('SELECT * FROM testimonials ORDER BY waiting DESC, position, id').all().map((r) => ({ ...parseRow(r), waiting: !!r.waiting, email: r.email }))
    : db.prepare('SELECT * FROM testimonials WHERE published = 1 ORDER BY position, id').all().map(parseRow)
