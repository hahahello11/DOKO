import assert from 'node:assert/strict'
import { request } from 'node:http'
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { ADMIN, startServer } from './helpers.js'

let s
before(async () => (s = await startServer({ samples: true })))
after(() => s.stop())
const post = (url, body, extra) => s.call(url, { method: 'POST', body, ...extra })
const person = (n) => ({ name: 'V', email: `v${n}@example.com`, password: 'Abcdefg1!' })

test('reset links use SITE_URL, never the Host header', async () => {
  await post('/api/auth/signup', person(1))
  await new Promise((ok) => {
    const r = request({ port: s.port, path: '/api/auth/forgot', method: 'POST', headers: { Host: 'evil.example', 'Content-Type': 'application/json' } }, (x) => x.resume().on('end', ok))
    r.end(JSON.stringify({ email: 'v1@example.com' }))
  })
  assert.doesNotMatch(s.log(), /evil\.example/)
  const token = s.log().match(new RegExp(`${s.base}/reset#token=([\\w-]+)`))?.[1]
  assert.ok(token)
  assert.equal((await post('/api/auth/reset', { token, password: 'New-password-1' })).status, 200)
  assert.equal((await post('/api/auth/reset', { token, password: 'New-password-2' })).status, 400)
})

test('the live server refuses to start without SITE_URL', async () => {
  const x = await startServer({ args: ['--prod'], env: { SITE_URL: '' } })
  assert.equal(await Promise.race([x.exited, new Promise((r) => setTimeout(r, 3000, 'running'))]), 1)
  assert.match(x.log(), /SITE_URL/)
  await x.stop()
})

test('a double click on sign-up gives a clear answer', async () => {
  const r = await Promise.all([post('/api/auth/signup', person(2)), post('/api/auth/signup', person(2))])
  assert.deepEqual(r.map((x) => x.status).sort(), [201, 409])
})

test('a damaged cookie is ignored', async () => {
  assert.equal((await s.call('/api/content', { headers: { cookie: 'doko_session=%E0%A4%A' } })).status, 200)
})

test('a missing upload reveals nothing about the server', async () => {
  const r = await s.call('/uploads/nope.jpg')
  assert.equal(r.status, 404)
  assert.doesNotMatch(r.text, /ENOENT|[A-Z]:\\|\/uploads\//)
})

test('security headers are set', async () => {
  const h = (await s.call('/api/health')).headers
  assert.match(h.get('content-security-policy'), /frame-ancestors 'none'/)
  assert.equal(h.get('x-content-type-options'), 'nosniff')
  assert.ok(h.get('referrer-policy'))
})

test('admin endpoints need the admin, and other sites cannot post', async () => {
  const visitor = {}
  await post('/api/auth/signup', person(3), { as: visitor })
  assert.equal((await s.call('/api/admin/requests', { as: visitor })).status, 401)
  assert.equal((await post('/api/auth/logout', {}, { headers: { Origin: 'https://evil.example' } })).status, 403)
})

test('uploads go to DATA_DIR and are checked by content', async () => {
  const as = await s.admin()
  const up = async (url, bytes) => {
    const form = new FormData()
    form.append('file', new Blob([bytes]), 'x.jpg')
    const r = await fetch(s.base + url, { method: 'POST', body: form, headers: { cookie: as.cookie } })
    return { status: r.status, ...(await r.json()) }
  }
  const ok = await up('/api/admin/upload', new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]))
  assert.equal(ok.status, 201)
  assert.ok(existsSync(path.join(s.dir, ok.url)))
  const film = await up('/api/admin/upload-video', new TextEncoder().encode('\0\0\0\x18ftypmp42 and more'))
  assert.equal(film.status, 201)
  const files = () => readdirSync(path.join(s.dir, 'uploads')).length
  const n = files()
  assert.equal((await up('/api/admin/upload', new TextEncoder().encode('<script>hi</script>'))).status, 400)
  assert.equal((await up('/api/admin/upload-video', new TextEncoder().encode('not a film at all'))).status, 400)
  assert.equal(files(), n)
})

// Last: it uses up the shared allowance of wrong admin guesses.
test('wrong admin guesses are limited even from changing addresses', async () => {
  const seen = []
  for (let i = 0; i < 40; i++) seen.push((await post('/api/auth/admin/login', { email: ADMIN.email, password: 'nope' })).status)
  assert.equal(seen[0], 401)
  assert.equal(seen.at(-1), 429)
})

test('a new password needs 8 characters, a number, a capital letter and a symbol', async () => {
  const rejected = { 'Abcde1!': 'At least 8', 'Abcdefgh!': 'A number', 'abcdefg1!': 'A capital', 'Abcdefgh1': 'A symbol' }
  for (const [password, why] of Object.entries(rejected)) {
    const r = await post('/api/auth/signup', { ...person(50), password })
    assert.equal(r.status, 400, password)
    assert.ok(r.json.errors.password.includes(why), r.json.errors.password)
    assert.equal(r.json.errors.password.split('·').length, 1) // only what is missing
  }
  assert.equal((await post('/api/auth/signup', { ...person(50), password: undefined })).status, 400)
  assert.equal((await post('/api/auth/signup', { ...person(50), password: 'Abcdef1!' })).status, 201)
})
