import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { after, before, test } from 'node:test'
import { PLAN, startServer } from './helpers.js'

let s, admin
before(async () => {
  s = await startServer()
  admin = await s.admin()
})
after(() => s.stop())
const site = async () => (await s.call('/api/admin/site', { as: admin })).json.site
const save = (body) => s.call('/api/admin/site', { method: 'PUT', body, as: admin })

test('fresh start: 29 tours live, one featured', async () => {
  const c = (await s.call('/api/content')).json
  assert.equal(c.journeys.length, 29)
  assert.deepEqual(c.journeys.slice(0, 8).map((j) => j.region), ['Israel', 'Israel', 'Israel', 'United Kingdom', 'United Kingdom', 'Spain', 'Greece', 'Switzerland'])
  assert.ok(c.journeys.every((j) => j.departures.length))
  assert.equal(c.journeys.filter((j) => j.featured).length, 1)
})

test('site content survives an unchanged save', async () => {
  const before = await site()
  assert.deepEqual((await save(before)).json.site, before)
})

test('business name and page title cannot be blank', async () => {
  const x = await site()
  x.brand.name = ' '
  x.seo.title = ''
  const r = await save(x)
  assert.equal(r.status, 400)
  assert.deepEqual(Object.keys(r.json.errors).sort(), ['brand.name', 'seo.title'])
})

test('long pages in any script are accepted', async () => {
  const x = await site()
  const long = 'नमस्ते '.repeat(2800)
  for (const k of ['terms', 'privacy', 'about']) x.pages[k].body = long
  assert.equal((await save(x)).status, 200)
})

test('loading screen switch, wording and lists save; blank wording returns to the original', async () => {
  const x = await site()
  x.brand.loader = false
  x.words.buttons.explore = 'Look around'
  x.words.buttons.back = '  '
  x.lists.activities.push({ id: '', label: 'Star gazing' })
  const got = (await save(x)).json.site
  assert.equal(got.brand.loader, false)
  assert.equal(got.words.buttons.explore, 'Look around')
  assert.equal(got.words.buttons.back, 'Back')
  assert.deepEqual(got.lists.activities.at(-1), { id: 'star-gazing', label: 'Star gazing' })
  const j = (await s.call('/api/admin/journeys', { as: admin })).json.items.find((x) => x.slug === 'khumbu')
  await s.call(`/api/admin/journeys/${j.id}`, { method: 'PUT', body: { ...j, activities: ['star-gazing', 'bogus'] }, as: admin })
  assert.deepEqual((await s.call('/api/content')).json.journeys.find((y) => y.id === j.id).activities, ['star-gazing'])
})

test('renaming a tour keeps old links and past requests working', async () => {
  await s.call('/api/plan', { method: 'POST', body: { ...PLAN, journey: 'lofoten', days: 7 } })
  const list = async () => (await s.call('/api/admin/journeys', { as: admin })).json.items
  const j = (await list()).find((x) => x.slug === 'lofoten')
  const put = (slug) => s.call(`/api/admin/journeys/${j.id}`, { method: 'PUT', body: { ...j, slug }, as: admin })
  await put('lofoten-isles')
  await put('lofoten-sea')
  const c = (await s.call('/api/content')).json
  assert.equal(c.redirects.lofoten, 'lofoten-sea')
  assert.equal(c.redirects['lofoten-isles'], 'lofoten-sea')
  const reqs = (await s.call('/api/admin/requests', { as: admin })).json.items
  assert.equal(reqs.find((r) => r.title === j.title).slug, 'lofoten-sea')
  await put('lofoten')
  assert.equal((await s.call('/api/content')).json.redirects.lofoten, undefined)
})

test('an older database is backed up before it is upgraded, and keeps its edits', async () => {
  const old = await startServer()
  await old.stop({ keep: true })
  const file = path.join(old.dir, 'doko.db')
  const db = new DatabaseSync(file)
  db.exec("PRAGMA user_version = 0; DROP TABLE IF EXISTS subscribers; DROP TABLE IF EXISTS slug_redirects; DELETE FROM journeys WHERE slug = 'bali'")
  // The review table as it was, and a site saved with the old standard timing for places but its own for reviews.
  db.exec("DELETE FROM settings WHERE key = 'new-journeys'; DELETE FROM journeys WHERE position < 8")
  db.exec('ALTER TABLE testimonials DROP COLUMN waiting; ALTER TABLE testimonials DROP COLUMN email')
  db.prepare("INSERT INTO settings (key, data) VALUES ('site', ?)").run(JSON.stringify({ brand: { since: '2009', about: 'DOKO Tours & Travels. Small-group journeys since 2009, led by people from the places you visit.' }, sections: { destinations: { seconds: 5, intro: 'Old places. Scroll along the strip and pick one to see its journey.' }, testimonials: { seconds: 12 } } }))
  db.close()
  const again = await startServer({ dataDir: old.dir })
  assert.equal((await again.call('/api/content')).json.journeys.length, 28)
  const { site: upgraded, testimonials } = (await again.call('/api/content')).json
  assert.deepEqual([upgraded.sections.destinations.seconds, upgraded.sections.testimonials.seconds, testimonials.length], [3, 12, 3])
  assert.doesNotMatch(JSON.stringify(upgraded), /2009/)
  assert.equal(upgraded.sections.destinations.intro, 'Old places. Pick one to see its journey.')
  assert.equal(upgraded.brand.about, 'DOKO Tours & Travels. Small-group journeys, led by people from the places you visit.')
  // The new tours come first, live.
  const as = await again.admin()
  const { items } = (await again.call('/api/admin/journeys', { as })).json
  assert.deepEqual([items.length, items.every((x) => x.published), items.slice(8, 12).map((x) => x.slug).join()], [28, true, 'iceland,lofoten,amalfi,khumbu'])
  assert.ok(readdirSync(path.join(old.dir, 'backups')).some((f) => f.startsWith('before-upgrade')))
  await again.stop()
})

test('visa answers reach visitors only once they are confirmed', async () => {
  const x = await site()
  const i = x.visa.rules.findIndex((r) => r.from === 'Israel' && r.to === 'Italy')
  Object.assign(x.visa.rules[i], { kind: 'none', fee: 'SECRET-FEE', note: 'Up to 90 days.' })
  assert.equal((await save(x)).status, 200)
  const seen = async () => (await s.call('/api/content')).json.site.visa.rules[i]
  assert.deepEqual(await seen(), { from: 'Israel', to: 'Italy', purpose: '', confirmed: false })
  x.visa.rules[i].confirmed = true
  await save(x)
  assert.equal((await seen()).fee, 'SECRET-FEE')

  const wrong = await site()
  wrong.visa.rules = [{ from: 'Israel', to: 'Italy', kind: 'none' }, { from: 'israel', to: 'ITALY', kind: 'visa' }, { from: 'Israel', to: '' }, { from: 'A', to: 'B', confirmed: true }]
  wrong.recent.photos = [{ image: 'not a photo', place: '', alt: 'x' }, {}]
  assert.deepEqual(Object.keys((await save(wrong)).json.errors).sort(), ['recent.photos.0.image', 'recent.photos.0.place', 'visa.rules.1.to', 'visa.rules.2.to', 'visa.rules.3.kind'])
})

test('every tour that comes with the site can be saved as it is, hidden and published again', async () => {
  const { items } = (await s.call('/api/admin/journeys', { as: admin })).json
  for (const j of items) assert.equal((await s.call(`/api/admin/journeys/${j.id}`, { method: 'PUT', body: j, as: admin })).status, 200, j.slug)
  const [first] = items
  const live = async () => (await s.call('/api/content')).json.journeys.some((j) => j.id === first.id)
  for (const published of [false, true]) {
    assert.equal((await s.call(`/api/admin/journeys/${first.id}`, { method: 'PATCH', body: { published }, as: admin })).status, 200)
    assert.equal(await live(), published)
  }
})

test('the countries and reasons in the visa checker belong to the admin', async () => {
  const x = await site()
  assert.deepEqual(x.lists.purposes.map((p) => p.id), ['holiday', 'family', 'business'])
  x.visa.countries = ' Italy \r\n\nGreenland\nItaly'
  x.lists.purposes.push({ label: 'Medical care' })
  const got = (await save(x)).json.site
  assert.equal(got.visa.countries, 'Italy\nGreenland')
  assert.equal(got.lists.purposes.at(-1).id, 'medical-care')
  got.visa.countries = '  '
  assert.match((await save(got)).json.site.visa.countries, /^Afghanistan\n/) // empty brings the full list back
})
