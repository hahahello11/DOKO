import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dayRange, monthOf, pricePerPerson, showDate } from '../../src/lib/estimate.js'
import { legacyPath, matchRoute } from '../../src/lib/routes.js'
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
