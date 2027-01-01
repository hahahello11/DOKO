// What search engines receive: readable text, clear titles, company data, and one address per page.
import assert from 'node:assert/strict'
import { request } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { startServer } from './helpers.js'

let s, admin
before(async () => {
  s = await startServer({ args: ['--prod'] })
  admin = await s.admin()
})
after(() => s.stop())

const page = async (url) => {
  const { text, status } = await s.call(url)
  const pick = (re) => text.match(re)?.[1]
  return {
    status, html: text, title: pick(/<title>([^<]*)/), description: pick(/name="description" content="([^"]*)/), robots: pick(/name="robots" content="([^"]*)/),
    words: (pick(/<div id="page-text"[^>]*>([\s\S]*?)<\/div><noscript>/) || ''), data: JSON.parse(pick(/ld\+json">([\s\S]*?)<\/script>/) || 'null')?.['@graph'] || [],
  }
}

test('every public page has its own title and description, one main heading, and its text without scripts', async () => {
  const urls = [...(await s.call('/sitemap.xml')).text.matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname)
  assert.equal(urls.length, 18)
  const all = await Promise.all(urls.map(page))
  all.forEach((p, i) => {
    assert.equal(p.status, 200, urls[i])
    assert.match(p.robots, /max-image-preview/, urls[i])
    assert.equal(p.words.match(/<h1>/g)?.length, 1, `${urls[i]} has one main heading`)
    assert.ok(p.words.replace(/<[^>]+>/g, '').length > 300, `${urls[i]} has text`)
    assert.doesNotMatch(p.words, /undefined|null|NaN|\[object/, urls[i])
  })
  assert.equal(new Set(all.map((p) => p.title)).size, urls.length)
  const described = all.filter((_, i) => !['/terms', '/privacy'].includes(urls[i]))
  assert.equal(new Set(described.map((p) => p.description)).size, described.length)
  assert.ok(described.every((p) => p.description.length <= 180))
})

test('a tour is found by its place, and links lead to every tour', async () => {
  const hermon = await page('/tours/mount-hermon')
  assert.equal(hermon.title, 'Mount Hermon tour: Brunch in the Snow | DOKO Tours &amp; Travel')
  assert.match(hermon.words, /Cable car/)
  assert.match(hermon.words, /16 Jan 2027|Ask|₪350/)
  const trip = hermon.data.find((x) => x['@type'] === 'TouristTrip')
  assert.deepEqual(trip.offers.map((o) => [o.price, o.priceCurrency]), [[350, 'ILS']])
  assert.deepEqual(hermon.data.find((x) => x['@type'] === 'BreadcrumbList').itemListElement.map((x) => x.name), ['DOKO', 'All tours', 'Mount Hermon'])
  const { words } = await page('/tours')
  for (const slug of ['mount-hermon', 'eilat', 'south-korea']) assert.ok(words.includes(`href="/tours/${slug}"`), slug)
})

test('the company data says who and where we are, and never includes reviews', async () => {
  const home = await page('/')
  const company = home.data.find((x) => x['@type'] === 'TravelAgency')
  assert.deepEqual([company.name, company.telephone, company.address.addressLocality, company.address.addressCountry, company.department.length], ['DOKO Tours & Travel', '+972 53-591-9702', 'Tel Aviv', 'Israel', 2])
  assert.equal(company.address.streetAddress, 'Yesud ha-Ma’ala St 27')
  assert.match(company.sameAs[0], /facebook/)
  assert.ok(home.data.some((x) => x['@type'] === 'WebSite'))
  const { testimonials } = (await s.call('/api/content')).json
  assert.ok(testimonials.length)
  assert.doesNotMatch(JSON.stringify(home.data), /review|rating/i)
  for (const t of testimonials) assert.ok(!home.words.includes(t.name))
})

test('private and missing pages stay out of search, and say nothing extra', async () => {
  for (const url of ['/login', '/signup', '/admin', '/no-such-page', '/tours/no-such-tour']) {
    const p = await page(url)
    assert.deepEqual([p.robots, p.words, p.data.length], ['noindex', '', 0], url)
  }
})

test('the Google code: the whole tag or the code alone, nothing else; titles can be changed', async () => {
  const before = (await s.call('/api/admin/site', { as: admin })).json.site
  const save = (seo) => s.call('/api/admin/site', { method: 'PUT', body: { ...before, seo: { ...before.seo, ...seo } }, as: admin })
  assert.equal((await save({ google: '<meta name="google-site-verification" content="AbC_123-xyzXYZ4567890" />' })).json.site.seo.google, 'AbC_123-xyzXYZ4567890')
  assert.match((await page('/')).html, /<meta name="google-site-verification" content="AbC_123-xyzXYZ4567890" \/>/)
  assert.ok((await save({ google: '<script>alert(1)</script>' })).json.errors['seo.google'])
  await save({ tour: '{place}, {region}', pages: { ...before.seo.pages, visa: { title: 'Visas <by> us', description: '' } } })
  assert.match((await page('/tours/eilat')).title, /^Eilat, Israel \|/)
  const visa = await page('/visa')
  assert.match(visa.title, /^Visas &lt;by&gt; us \|/)
  assert.match(visa.description, /^Whether you are leaving Israel/) // blank goes back to the page's own intro
  await save({})
})

test('the host’s own address leads to the real one', async () => {
  const ask = (host, url) => new Promise((ok, no) => request(`${s.base}${url}`, { headers: { host } }, (r) => { r.resume(); ok([r.statusCode, r.headers.location]) }).on('error', no).end())
  assert.deepEqual(await ask('dokotour.onrender.com', '/tours/eilat?x=1'), [301, `${s.base}/tours/eilat?x=1`])
  assert.equal((await ask('dokotour.onrender.com', '/api/health'))[0], 200)
})

test('the old home page title is replaced once, but never the admin’s own', async () => {
  const upgrade = async (title) => {
    const old = await startServer()
    await old.stop({ keep: true })
    const db = new DatabaseSync(path.join(old.dir, 'doko.db'))
    db.exec('PRAGMA user_version = 9')
    db.prepare("INSERT INTO settings (key, data) VALUES ('site', ?)").run(JSON.stringify({ seo: { title } }))
    db.close()
    const again = await startServer({ dataDir: old.dir })
    const now = (await again.call('/api/content')).json.site.seo.title
    await again.stop()
    return now
  }
  assert.deepEqual(await Promise.all(['DOKO Tours & Travel: Go where the map goes quiet', 'My own'].map(upgrade)), ['DOKO Tours & Travel, Tel Aviv: tours, visas and flights', 'My own'])
})
