import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { dayRange, monthOf, pricePerPerson, showDate } from '../../src/lib/estimate.js'
import { legacyPath, matchRoute } from '../../src/lib/routes.js'
import { spread } from '../../src/lib/route.js'
import { findRule } from '../../src/lib/visa.js'
import { sendWays, waLink } from '../../src/lib/whatsapp.js'
import { chapterNumbers } from '../../src/lib/chapters.js'
import { SITE_DEFAULTS } from '../../src/data/site.js'
import { targetSize } from '../../src/admin/photo.js'

test('prices', () => {
  const journey = { days: 14, price: 4280, rate: 300 }
  assert.equal(pricePerPerson({ journey, days: 14 }), 4280)
  assert.equal(pricePerPerson({ journey, days: 14, departure: { price: 4520 } }), 4520)
  assert.equal(pricePerPerson({ journey, days: 14, departure: {} }), 4280)
  assert.equal(pricePerPerson({ journey, days: 10 }), 3000)
  assert.equal(pricePerPerson({ journey, days: 14, factor: 1.45 }), 6210)
})
test('trip lengths and dates', () => {
  assert.deepEqual(dayRange(null), [5, 21])
  assert.deepEqual(dayRange({ days: 24 }), [5, 24])
  assert.deepEqual(dayRange({ days: 3 }), [3, 21])
  assert.equal(monthOf('2027-10-19'), 'Oct')
  assert.equal(showDate('2027-10-09'), '9 Oct 2027')
})
test('addresses', () => {
  assert.deepEqual(matchRoute('/tours/khumbu/'), { name: 'journey', slug: 'khumbu' })
  assert.equal(matchRoute('/wp-admin').name, 'missing')
  assert.equal(legacyPath('#/journey/khumbu'), '/tours/khumbu')
  assert.equal(legacyPath('#/tours?country=Nepal'), '/tours?country=Nepal')
  assert.equal(legacyPath('#/reset?token=a-b_c'), '/reset#token=a-b_c')
  assert.equal(legacyPath('#atlas'), null)
})
test('photo sizes', () => {
  assert.equal(targetSize(1200, 800), null)
  assert.deepEqual(targetSize(4800, 2400), [2400, 1200])
})
test('pins that are close together are eased apart, others stay', () => {
  const at = [[86.86, 27.86], [83.88, 28.53], [85.36, 27.72], [84.43, 27.53], [83.97, 29.18], [89.36, 27.49], [83.97, 29.18], [-19, 64.6]]
  const out = spread(at.map((coords) => ({ coords })))
  for (let i = 0; i < out.length; i++)
    for (let k = 0; k < i; k++) {
      const flat = Math.cos((out[i][1] * Math.PI) / 180)
      assert.ok(Math.hypot((out[i][0] - out[k][0]) * flat, out[i][1] - out[k][1]) > 2.6, `${i} and ${k}`)
    }
  assert.deepEqual(out[7], at[7])
  for (const [i, p] of out.entries()) assert.ok(Math.hypot(p[0] - at[i][0], p[1] - at[i][1]) < 7, 'stays near its place')
})
test('visa rules: a rule for the reason wins over the general one', () => {
  const rules = [{ from: 'Israel', to: 'India', purpose: '', kind: 'online' }, { from: 'Israel', to: 'India', purpose: 'study', kind: 'visa' }]
  assert.equal(findRule(rules, { from: 'israel', to: 'India', purpose: 'study' }).kind, 'visa')
  assert.equal(findRule(rules, { from: 'Israel', to: 'India', purpose: 'holiday' }).kind, 'online')
  assert.equal(findRule(rules, { from: 'India', to: 'Israel', purpose: 'holiday' }), null)
})
test('WhatsApp numbers and ways to send', () => {
  assert.equal(waLink('00972 (52) 123-4567'), 'https://wa.me/972521234567')
  assert.equal(waLink('052 123 4567'), '')
  assert.deepEqual(sendWays({ whatsapp: '', contactBy: 'whatsapp' }), ['email'])
  assert.deepEqual(sendWays({ whatsapp: '+972521234567', contactBy: 'choose' }), ['email', 'whatsapp'])
})
test('both looks are easy to read', () => {
  const css = readFileSync(new URL('../../src/index.css', import.meta.url), 'utf8')
  const read = (block) => Object.fromEntries([...block.matchAll(/--color-([\w-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]))
  const lemon = read(css.split('@theme')[1].split('}')[0])
  const raspberry = { ...lemon, ...read(css.split("[data-look='raspberry'] {")[1].split('}')[0]) }
  assert.notEqual(lemon.action, raspberry.action)
  const light = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  for (const [name, c] of Object.entries({ lemon, raspberry }))
    for (const [text, ground] of [['on-action', 'action'], ['on-action', 'action-hover'], ['brass-deep', 'sand'], ['brass-deep', 'shell'], ['brass', 'deep'], ['brass', 'ocean'], ['ink', 'sand'], ['muted', 'sand'], ['teal', 'sand'], ['sun', 'deep']]) {
      const [a, b] = [light(c[text]), light(c[ground])].sort((x, y) => y - x)
      assert.ok((a + 0.05) / (b + 0.05) >= 4.5, `${name}: ${text} on ${ground}`)
    }
})
test('chapter numbers have no gaps', () => {
  const all = { site: SITE_DEFAULTS, upcoming: [1], experiences: [1], testimonials: [1] }
  assert.equal(chapterNumbers(all).footer, '11') // the experiences chapter is switched off
  const less = chapterNumbers({ ...all, upcoming: [], testimonials: [], site: { ...SITE_DEFAULTS, recent: { photos: [] } } })
  assert.deepEqual([less.visa, less.recent, less.destinations, less.footer], ['02', undefined, '03', '08'])
})
