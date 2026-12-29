import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { after, before, test } from 'node:test'
import { PLAN, startServer } from './helpers.js'

let s, admin
before(async () => {
  s = await startServer({ samples: true })
  admin = await s.admin()
})
after(() => s.stop())
const site = async () => (await s.call('/api/admin/site', { as: admin })).json.site
const save = (body) => s.call('/api/admin/site', { method: 'PUT', body, as: admin })

test('fresh start: our nine tours live, no made-up prices or contact details, samples hidden', async () => {
  const fresh = await startServer()
  const c = (await fresh.call('/api/content')).json
  assert.equal(c.journeys.map((j) => j.slug).join(), 'mount-hermon,eilat,jerusalem,dead-sea-masada,galilee,london-scotland,europe-christmas,five-countries,south-korea')
  assert.deepEqual(c.journeys.filter((j) => j.featured).map((j) => j.slug), ['mount-hermon'])
  assert.ok(c.journeys.every((j) => j.price === null))
  assert.deepEqual(c.journeys.filter((j) => j.priceIls).map((j) => [j.slug, j.priceIls]), [['mount-hermon', 350]])
  assert.ok(c.journeys.slice(2, 5).every((j) => !j.departures.length))
  assert.doesNotMatch(JSON.stringify([c.site.brand, c.site.pages.contact]), /555 0199|Kathmandu|Lisbon/)
  const { items } = (await fresh.call('/api/admin/journeys', { as: await fresh.admin() })).json
  assert.deepEqual([items.length, items.filter((j) => !j.published).length], [35, 26])
  await fresh.stop()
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

test('offices: names, order and the main office save; mistakes are explained', async () => {
  const before = await site()
  const { offices } = before.pages.contact
  assert.deepEqual(offices.map((o) => [o.country, o.name, o.main]), [['Israel', 'Bigyan Nepal', true], ['New Zealand', 'Anuradha Nepal', false], ['Nepal', '', false]])
  const with_ = (list, facebook = before.brand.facebook) => save({ ...before, brand: { ...before.brand, facebook }, pages: { ...before.pages, contact: { ...before.pages.contact, offices: list } } })

  const [israel, nz, nepal] = offices
  const london = { country: 'United Kingdom', city: 'London', name: 'New Person', phone: '+44 20 7946 0000', address: '', email: '', main: true }
  const changed = (await with_([nz, { ...nepal, name: 'A Name' }, { ...israel, main: false }, london, { country: '', city: '' }])).json.site.pages.contact.offices
  assert.deepEqual(changed.map((o) => [o.country, o.name, o.main]), [['New Zealand', 'Anuradha Nepal', false], ['Nepal', 'A Name', false], ['Israel', 'Bigyan Nepal', false], ['United Kingdom', 'New Person', true]])
  // Without a choice, or with two, one office is still the main one.
  assert.deepEqual((await with_([nz, nepal])).json.site.pages.contact.offices.map((o) => o.main), [true, false])
  assert.deepEqual((await with_([nz, israel, london])).json.site.pages.contact.offices.map((o) => o.main), [false, true, false])

  const bad = await with_([{ ...nz, country: '', city: '' }, { ...israel, email: 'nope' }], 'javascript:alert(1)')
  assert.deepEqual(Object.keys(bad.json.errors).sort(), ['brand.facebook', 'pages.contact.offices.0.country', 'pages.contact.offices.1.email'])
  assert.equal((await with_(offices, '')).json.site.brand.facebook, '')
  await save(before)
})

test('the three offices replace the single old one, but never the admin’s own', async () => {
  const upgrade = async (office) => {
    const s = await startServer()
    await s.stop({ keep: true })
    const db = new DatabaseSync(path.join(s.dir, 'doko.db'))
    db.exec('PRAGMA user_version = 5')
    db.prepare("INSERT INTO settings (key, data) VALUES ('site', ?)").run(JSON.stringify({ brand: { offices: 'Tel Aviv' }, pages: { contact: { offices: [office] } } }))
    db.close()
    const again = await startServer({ dataDir: s.dir })
    const { site: now } = (await again.call('/api/content')).json
    await again.stop()
    return [now.brand.offices, now.pages.contact.offices.map((o) => o.country || o.city).join()]
  }
  const old = { city: 'Tel Aviv', address: 'Yessod HaMa’ala 27', phone: '+972 53-591-9702', email: '' }
  assert.deepEqual(await Promise.all([upgrade(old), upgrade({ ...old, phone: '+972 50 000 0000' })]), [['', 'Israel,New Zealand,Nepal'], ['Tel Aviv', 'Tel Aviv']])
})

test('prices in dollars and shekels: typed, worked out, saved with the request', async () => {
  const before = await site()
  const rate = (ilsPerDollar) => save({ ...before, prices: { ilsPerDollar } })
  assert.equal((await rate('abc')).json.errors['prices.ilsPerDollar'] !== undefined, true)
  assert.equal((await rate(99)).status, 400)
  assert.equal((await rate('3.5')).json.site.prices.ilsPerDollar, 3.5)

  const all = (await s.call('/api/admin/journeys', { as: admin })).json.items
  const eilat = all.find((j) => j.slug === 'eilat')
  const put = (x) => s.call(`/api/admin/journeys/${eilat.id}`, { method: 'PUT', body: { ...eilat, ...x }, as: admin })
  assert.deepEqual(Object.keys((await put({ priceIls: 'x', departures: [{ date: '2099-01-01', priceIls: 1.5 }] })).json.errors).sort(), ['departures.0', 'priceIls'])
  assert.equal((await put({ priceIls: 700, departures: [{ date: '2099-01-01', price: 250 }, { date: '2099-02-01' }] })).status, 200)
  // The admin keeps what was typed; visitors see both.
  const raw = (await s.call('/api/admin/journeys', { as: admin })).json.items.find((j) => j.slug === 'eilat')
  assert.deepEqual([raw.price, raw.priceIls, raw.departures[0].priceIls], [null, 700, undefined])
  const shown = (await s.call('/api/content')).json
  const tour = shown.journeys.find((j) => j.slug === 'eilat')
  assert.deepEqual([tour.price, tour.priceIls, tour.departures[0].price, tour.departures[0].priceIls], [200, 700, 250, 875])
  assert.deepEqual(shown.upcoming.filter((t) => t.title === 'Mount Hermon').map((t) => [t.priceUsd, t.priceIls]), [[100, 350]])

  const r = await s.call('/api/plan', { method: 'POST', body: { ...PLAN, journey: 'eilat', days: 2, travellers: 3, departure: '2099-01-01' } })
  assert.equal(r.status, 200, r.text)
  const saved = (await s.call('/api/admin/requests', { as: admin })).json.items.find((x) => x.ref === r.json.ref)
  assert.deepEqual([saved.perPerson, saved.perPersonIls, saved.total, saved.totalIls], [250, 875, 750, 2625])
  assert.match(s.log(), /Estimate: \$250 \/ ₪875 per person, \$750 \/ ₪2,625 total/)
  await put({})
  await save(before)
})

test('Mount Hermon’s price in words becomes a number, but the admin’s own words stay', async () => {
  const old = await startServer()
  await old.stop({ keep: true })
  const db = new DatabaseSync(path.join(old.dir, 'doko.db'))
  db.exec("PRAGMA user_version = 6; UPDATE journeys SET data = json_set(data, '$.priceIls', null, '$.priceText', '350 NIS per person') WHERE slug = 'mount-hermon'")
  db.exec("UPDATE journeys SET data = json_set(data, '$.priceText', '900 NIS') WHERE slug = 'eilat'; UPDATE upcoming SET data = json_set(data, '$.priceIls', null, '$.price', '350 NIS per person') WHERE id = 1")
  db.close()
  const again = await startServer({ dataDir: old.dir })
  const { journeys, upcoming } = (await again.call('/api/content')).json
  await again.stop()
  assert.deepEqual(journeys.slice(0, 2).map((j) => [j.priceIls, j.priceText]), [[350, ''], [null, '900 NIS']])
  assert.deepEqual([upcoming[0]?.priceIls, upcoming[0]?.price], [350, ''])
})

test('an older database is backed up before it is upgraded, and keeps its edits', async () => {
  const old = await startServer()
  await old.stop({ keep: true })
  const file = path.join(old.dir, 'doko.db')
  const db = new DatabaseSync(file)
  db.exec("PRAGMA user_version = 0; DROP TABLE IF EXISTS subscribers; DROP TABLE IF EXISTS slug_redirects; DELETE FROM journeys WHERE slug = 'bali'")
  // As it was before DOKO's own tours: only samples, all live, plus one tour and one price that are the admin's own.
  db.exec("DELETE FROM settings WHERE key = 'our-tours'; DELETE FROM journeys WHERE slug IN ('mount-hermon', 'eilat', 'london-scotland', 'europe-christmas', 'five-countries', 'south-korea'); UPDATE journeys SET published = 1")
  db.exec("UPDATE journeys SET slug = 'our-own-petra' WHERE slug = 'khumbu'")
  // The review table as it was, and a site saved with the old standard timing for places but its own for reviews.
  db.exec("DELETE FROM settings WHERE key = 'new-journeys'; DELETE FROM journeys WHERE slug IN ('jerusalem', 'dead-sea-masada', 'london', 'isle-of-skye', 'granada', 'naxos', 'lauterbrunnen'); UPDATE journeys SET data = json_set(data, '$.price', 777) WHERE slug = 'galilee'")
  db.exec('ALTER TABLE testimonials DROP COLUMN waiting; ALTER TABLE testimonials DROP COLUMN email')
  db.prepare("INSERT INTO settings (key, data) VALUES ('site', ?)").run(JSON.stringify({ booking: { depositNote: 'A $500 deposit holds your place, refundable up to 60 days before departure.' }, brand: { phone: '+977 1 555 0199', email: 'me@example.com', since: '2009', about: 'DOKO Tours & Travels. Small-group journeys since 2009, led by people from the places you visit.' }, sections: { destinations: { seconds: 5, intro: 'Old places. Scroll along the strip and pick one to see its journey.' }, testimonials: { seconds: 12 } } }))
  db.close()
  const again = await startServer({ dataDir: old.dir })
  const { journeys } = (await again.call('/api/content')).json
  assert.equal(journeys.map((j) => j.slug).join(), 'mount-hermon,eilat,jerusalem,dead-sea-masada,galilee,london-scotland,europe-christmas,five-countries,south-korea,our-own-petra')
  assert.deepEqual(journeys.slice(2, 5).map((j) => j.price), [null, null, 777])
  const { site: upgraded, testimonials } = (await again.call('/api/content')).json
  assert.deepEqual([upgraded.sections.destinations.seconds, upgraded.sections.testimonials.seconds, testimonials.length], [3, 12, 3])
  assert.doesNotMatch(JSON.stringify(upgraded), /2009|Travels/i) // the saved wording has the new name too
  assert.equal(upgraded.sections.destinations.intro, 'Old places. Pick one to see its journey.')
  assert.equal(upgraded.brand.about, 'DOKO Tours & Travel. Small-group journeys, led by people from the places you visit.')
  // The made-up phone and deposit are gone; the admin's own email address stays.
  assert.deepEqual([upgraded.brand.phone, upgraded.brand.email, upgraded.booking.depositNote], ['+972 53-591-9702', 'me@example.com', ''])
  const as = await again.admin()
  const { items } = (await again.call('/api/admin/journeys', { as })).json
  assert.deepEqual([items.length, items.filter((x) => !x.published).length], [34, 24]) // hidden, not deleted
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
  const first = items.find((j) => !j.featured)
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

test('upcoming tours: rules, details, order, hiding, and leaving once the date has passed', async () => {
  const add = (body) => s.call('/api/admin/upcoming', { method: 'POST', body, as: admin })
  const live = async () => (await s.call('/api/content')).json.upcoming
  const mine = async () => (await live()).filter((t) => t.title.startsWith('Test ')).map((t) => t.title)
  const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
  const tour = { title: 'Test one', date: inDays(5), image: '1610127685758-002974138232', alt: 'Snow', price: '₪350 per person', includes: ' Bus \n\nGuide\n' }

  assert.equal((await s.call('/api/admin/upcoming', { method: 'POST', body: tour })).status, 401)
  assert.deepEqual(Object.keys((await add({ until: 'soon' })).json.errors).sort(), ['alt', 'date', 'image', 'title', 'until'])
  assert.deepEqual(Object.keys((await add({ ...tour, until: inDays(4) })).json.errors), ['until'])

  const { id } = (await add(tour)).json
  await add({ ...tour, title: 'Test past', date: inDays(-1) })
  const second = (await add({ ...tour, title: 'Test two', date: inDays(0) })).json.id
  assert.deepEqual(await mine(), ['Test one', 'Test two'])
  const shown = (await live()).find((t) => t.id === id)
  assert.deepEqual([shown.price, shown.includes, shown.published], ['₪350 per person', 'Bus\nGuide', undefined])

  await s.call('/api/admin/upcoming/reorder', { method: 'POST', body: { ids: [second, id] }, as: admin })
  assert.deepEqual(await mine(), ['Test two', 'Test one'])
  await s.call(`/api/admin/upcoming/${second}`, { method: 'PATCH', body: { published: false }, as: admin })
  assert.deepEqual(await mine(), ['Test one'])
  await s.call(`/api/admin/upcoming/${id}`, { method: 'DELETE', as: admin })
  assert.deepEqual(await mine(), [])
})

test('the first upcoming tour comes once: deleted in the admin, it stays deleted', async () => {
  const one = await startServer()
  let as = await one.admin()
  const { items } = (await one.call('/api/admin/upcoming', { as })).json
  assert.deepEqual(items.map((t) => [t.title, t.date, t.priceIls]), [['Mount Hermon', '2027-01-16', 350], ['London & Scotland', '2027-03-20', null]])
  assert.equal((await one.call(`/api/admin/upcoming/${items[0].id}`, { method: 'PUT', body: items[0], as })).status, 200)
  for (const t of items) await one.call(`/api/admin/upcoming/${t.id}`, { method: 'DELETE', as })
  await one.stop({ keep: true })
  const again = await startServer({ dataDir: one.dir })
  as = await again.admin()
  assert.deepEqual((await again.call('/api/admin/upcoming', { as })).json.items, [])
  await again.stop()
})

test('a tour without a price or length: nothing invented, and requests still arrive', async () => {
  const { items } = (await s.call('/api/admin/journeys', { as: admin })).json
  const korea = items.find((j) => j.slug === 'south-korea')
  const put = (x) => s.call(`/api/admin/journeys/${korea.id}`, { method: 'PUT', body: { ...korea, ...x }, as: admin })
  assert.deepEqual(Object.keys((await put({ days: 'x', price: 'y' })).json.errors).sort(), ['days', 'price'])
  assert.deepEqual(Object.keys((await put({ departures: [{ date: '2099-01-01' }] })).json.errors), ['days'])
  const r = await s.call('/api/plan', { method: 'POST', body: { ...PLAN, journey: 'south-korea', month: 'Jan', days: 9 } })
  assert.equal(r.status, 200, r.text)
  const saved = (await s.call('/api/admin/requests', { as: admin })).json.items.find((x) => x.ref === r.json.ref)
  assert.deepEqual([saved.days, saved.perPerson, saved.total], [9, null, null])
  const dated = await s.call('/api/plan', { method: 'POST', body: { ...PLAN, journey: 'mount-hermon', days: 1, month: 'Jan' } })
  assert.equal(dated.status, 200, dated.text)
  assert.match(s.log(), /Estimate: ₪350 per person, ₪\d+ total/)
  assert.match(s.log(), /Price: To be confirmed/)
  assert.doesNotMatch(s.log(), /\$(NaN|null|0) per person/)
})
