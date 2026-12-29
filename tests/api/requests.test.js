import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { PLAN, startServer } from './helpers.js'

let s, admin
before(async () => {
  s = await startServer({ samples: true })
  admin = await s.admin()
})
after(() => s.stop())
const post = (url, body, extra) => s.call(url, { method: 'POST', body, ...extra })
const journey = async (slug) => (await s.call('/api/content')).json.journeys.find((j) => j.slug === slug)

test('a chosen departure keeps its date and price', async () => {
  const j = await journey('khumbu')
  const d = j.departures.find((x) => x.price !== j.price)
  const r = await post('/api/plan', { ...PLAN, month: 'Jan', days: 9, departure: d.date, travellers: 1 })
  assert.equal(r.status, 200, r.text)
  const saved = (await s.call('/api/admin/requests', { as: admin })).json.items.find((x) => x.ref === r.json.ref)
  assert.equal(saved.departure, d.date)
  assert.equal(saved.perPerson, d.price)
  assert.equal(saved.days, j.days)
  assert.match(s.log(), new RegExp(`Departure: .*${d.date.slice(0, 4)}`))
})

test('unknown, sold-out and overfull departures are refused', async () => {
  const base = (await s.call('/api/admin/journeys', { as: admin })).json.items.find((j) => j.slug === 'iceland')
  const departures = [{ date: '2099-05-01', status: 'soldout' }, { date: '2099-06-01', status: 'limited', seats: 1 }]
  await s.call(`/api/admin/journeys/${base.id}`, { method: 'PUT', body: { ...base, departures }, as: admin })
  for (const departure of ['2099-01-01', '2099-05-01', 'rubbish']) {
    const r = await post('/api/plan', { ...PLAN, journey: 'iceland', departure })
    assert.equal(r.status, 400)
    assert.ok(r.json.errors.departure)
  }
  const r = await post('/api/plan', { ...PLAN, journey: 'iceland', departure: '2099-06-01', travellers: 2 })
  assert.ok(r.json.errors.travellers)
})

test('the usual length costs the advertised price', async () => {
  const r = await post('/api/plan', PLAN)
  const saved = (await s.call('/api/admin/requests', { as: admin })).json.items.find((x) => x.ref === r.json.ref)
  assert.equal(saved.perPerson, (await journey('khumbu')).price)
})

test('tours shorter or longer than the slider can be requested at their own length', async () => {
  const base = (await s.call('/api/admin/journeys', { as: admin })).json.items.find((j) => j.slug === 'khumbu')
  for (const days of [3, 24]) {
    await post('/api/admin/journeys', { ...base, slug: `len-${days}`, days }, { as: admin })
    assert.equal((await post('/api/plan', { ...PLAN, journey: `len-${days}`, days })).status, 200)
  }
  assert.ok((await post('/api/plan', { ...PLAN, days: 24 })).json.errors.days)
})

test('built-in property names are not comfort levels', async () => {
  for (const comfort of ['constructor', 'toString', ['boutique'], {}]) {
    assert.ok((await post('/api/plan', { ...PLAN, comfort })).json.errors?.comfort, String(comfort))
  }
})

test('enquiries: good ones are saved, bad ones name the field', async () => {
  const who = { name: 'A', email: 'a@example.com' }
  const flight = { service: 'flights', from: 'A', to: 'B', start: '2099-03-01', end: '2099-03-09', travellers: 2 }
  assert.equal((await post('/api/enquiry', { ...who, ...flight })).status, 200)
  for (const [body, field] of [[{ service: 'constructor' }, 'service'], [{ ...flight, end: '2099-02-01' }, 'end'], [{ ...flight, start: '2020-01-01' }, 'start'], [{ ...flight, start: '2099-02-31' }, 'start'], [{ service: 'general' }, 'message'], [{ ...flight, travellers: 0 }, 'travellers']]) {
    assert.ok((await post('/api/enquiry', { ...who, ...body })).json.errors?.[field], field)
  }
})

test('confirmations carry no visitor text and stop after a few to one address', async () => {
  const body = { service: 'general', name: 'http://bad.example/x', email: 'victim@example.com', message: 'BUY-THIS-NOW' }
  const sent = []
  for (let i = 0; i < 5; i++) sent.push((await post('/api/enquiry', body)).json.emailed)
  assert.deepEqual(sent, [true, true, true, false, false])
  const mails = s.log().split('[mail:dry-run]').filter((m) => m.includes('to=victim@example.com'))
  assert.equal(mails.length, 3)
  for (const m of mails) assert.doesNotMatch(m, /BUY-THIS-NOW|bad\.example/)
})

test('newsletter sign-ups are saved once, listed and exported', async () => {
  for (const email of ['Reader@example.com', 'reader@example.com', '=cmd@example.com']) assert.equal((await post('/api/subscribe', { email })).status, 200)
  assert.equal((await s.call('/api/admin/subscribers')).status, 401)
  const { items } = (await s.call('/api/admin/subscribers', { as: admin })).json
  assert.equal(items.length, 2)
  const csv = await s.call('/api/admin/subscribers.csv', { as: admin })
  assert.match(csv.headers.get('content-type'), /text\/csv/)
  assert.match(csv.text, /"'=cmd@example\.com"/)
  assert.equal((await s.call(`/api/admin/subscribers/${items[0].id}`, { method: 'DELETE', as: admin })).status, 200)
  assert.equal((await s.call('/api/admin/subscribers', { as: admin })).json.items.length, 1)
})

test('a visitor’s story stays private until it is approved', async () => {
  const story = { quote: 'Quiet, high and kind.', name: 'Ana', trip: 'Khumbu, May', email: 'ana@example.com' }
  const stories = async () => (await s.call('/api/admin/testimonials', { as: admin })).json.items
  assert.deepEqual(Object.keys((await post('/api/story', {})).json.errors).sort(), ['email', 'name', 'quote', 'trip'])
  assert.ok((await post('/api/story', { ...story, quote: 'x'.repeat(401) })).json.errors.quote)
  await post('/api/story', { ...story, website: 'spam' })
  assert.ok(!(await stories()).some((x) => x.waiting))

  assert.equal((await post('/api/story', { ...story, published: true, waiting: 0 })).status, 200)
  assert.ok(!(await s.call('/api/content')).text.includes(story.quote))
  assert.match(s.log(), /New story to approve, from Ana/)
  const [mine] = await stories() // waiting ones come first
  assert.deepEqual([mine.waiting, mine.published, mine.email], [true, false, story.email])
  assert.equal((await s.call('/api/admin/overview', { as: admin })).json.waitingStories, 1)

  assert.equal((await post(`/api/admin/testimonials/${mine.id}/approve`, {})).status, 401)
  assert.equal((await post(`/api/admin/testimonials/${mine.id}/approve`, {}, { as: admin })).status, 200)
  const page = (await s.call('/api/content')).text
  assert.ok(page.includes(story.quote))
  assert.ok(!page.includes(story.email))
})

test('requests go by email or WhatsApp, as the admin allows and the visitor chooses', async () => {
  const site = (await s.call('/api/admin/site', { as: admin })).json.site
  const save = (brand) => s.call('/api/admin/site', { method: 'PUT', body: { ...site, brand: { ...site.brand, ...brand } }, as: admin })
  const ask = { service: 'general', name: 'Noa Levi', email: 'noa@example.com', message: 'Two of us & a dog?' }

  // No number yet: the choice does nothing.
  await save({ whatsapp: '' })
  assert.equal((await post('/api/enquiry', { ...ask, channel: 'whatsapp' })).json.whatsapp, undefined)
  for (const wrong of ['052-123 4567', '12345', 'javascript:alert(1)']) assert.ok((await save({ whatsapp: wrong })).json.errors['brand.whatsapp'], wrong)

  assert.equal((await save({ whatsapp: '+972 52-123 4567', contactBy: 'choose' })).status, 200)
  assert.equal((await post('/api/enquiry', { ...ask, channel: 'email' })).json.whatsapp, undefined)
  const { ref, whatsapp } = (await post('/api/enquiry', { ...ask, channel: 'whatsapp' })).json
  const link = new URL(whatsapp)
  assert.equal(link.origin + link.pathname, 'https://wa.me/972521234567')
  const text = link.searchParams.get('text')
  assert.ok(text.includes(ref) && text.includes('Noa') && text.includes(ask.message), text)
  const saved = (await s.call('/api/admin/enquiries', { as: admin })).json.items.find((x) => x.ref === ref)
  assert.equal(saved.channel, 'whatsapp')
  assert.match(s.log(), new RegExp(`New enquiry ${ref}`)) // the owner is emailed all the same

  // The admin decides for everyone.
  await save({ whatsapp: '+972521234567', contactBy: 'whatsapp' })
  const plan = (await post('/api/plan', { ...PLAN, notes: 'x'.repeat(2000) })).json
  assert.ok(plan.whatsapp.length < 2500 && decodeURIComponent(plan.whatsapp).includes(plan.ref))
  await save({ whatsapp: '+972521234567', contactBy: 'email' })
  assert.equal((await post('/api/plan', { ...PLAN, channel: 'whatsapp' })).json.whatsapp, undefined)
  await save({})
})

test('a visa request keeps the reason for travel', async () => {
  const r = await post('/api/enquiry', { service: 'visa', name: 'A', email: 'a@example.com', from: 'Israel', to: 'India', purpose: 'business', travellers: 1 })
  const { answers } = (await s.call('/api/admin/enquiries', { as: admin })).json.items.find((x) => x.ref === r.json.ref)
  assert.deepEqual(answers, [['Passport country', 'Israel'], ['Travelling to', 'India'], ['Reason for travel', 'Business'], ['Travellers', '1']])
})
