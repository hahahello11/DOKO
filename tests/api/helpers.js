// Starts a real server on a throwaway data folder. Nothing here can reach server/data.
import { spawn } from 'node:child_process'
import { randomBytes, scryptSync } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { after } from 'node:test'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const ADMIN = { email: 'admin@example.com', password: `test-${randomBytes(9).toString('hex')}` }
const salt = randomBytes(16)
const HASH = `scrypt$${salt.toString('base64')}$${scryptSync(ADMIN.password, salt, 64).toString('base64')}`

const freePort = () =>
  new Promise((ok) => {
    const s = createServer().listen(0, () => {
      const { port } = s.address()
      s.close(() => ok(port))
    })
  })

// If a test fails half-way, its server must not keep the run alive.
const running = new Set()
after(() => running.forEach((c) => c.kill()))

/** `samples`: also publishes the sample tours, which have the prices, lengths and dates that many tests need. */
export async function startServer({ env = {}, args = [], dataDir, samples = false } = {}) {
  const dir = dataDir || mkdtempSync(path.join(tmpdir(), 'doko-test-'))
  const port = await freePort()
  const base = `http://localhost:${port}`
  const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server/index.js', ...args], {
    cwd: ROOT,
    env: {
      ...process.env, DATA_DIR: dir, DB_PATH: path.join(dir, 'doko.db'), API_PORT: String(port), PORT: String(port), SITE_URL: base, TRUST_PROXY: '1',
      MAIL_DRY_RUN: 'true', MAIL_TO: 'owner@example.com', MAIL_FROM: 'site@example.com', ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD_HASH: HASH, ...env,
    },
  })
  running.add(child)
  child.on('exit', () => running.delete(child))
  let log = ''
  child.stdout.on('data', (d) => (log += d))
  child.stderr.on('data', (d) => (log += d))
  const exited = new Promise((r) => child.on('exit', r))
  await Promise.race([
    (async () => {
      for (let i = 0; i < 200 && !log.includes('listening'); i++) await new Promise((r) => setTimeout(r, 50))
    })(),
    exited,
  ])

  if (samples) {
    const db = new DatabaseSync(path.join(dir, 'doko.db'))
    db.exec('UPDATE journeys SET published = 1')
    db.close()
  }

  let ip = 1
  /** `as` keeps a cookie between calls: pass the same object each time. */
  const call = async (url, { method = 'GET', body, as = {}, headers = {} } = {}) => {
    const r = await fetch(base + url, {
      method,
      redirect: 'manual',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `10.0.${ip >> 8}.${ip++ & 255}`, ...(as.cookie ? { cookie: as.cookie } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const set = r.headers.get('set-cookie')
    if (set) as.cookie = set.split(';')[0]
    const text = await r.text()
    let json = null
    try {
      json = JSON.parse(text)
    } catch {
      /* not JSON */
    }
    return { status: r.status, headers: r.headers, text, json }
  }
  const admin = async () => {
    const as = {}
    const r = await call('/api/auth/admin/login', { method: 'POST', body: ADMIN, as })
    if (r.status !== 200) throw new Error(`admin login failed: ${r.text}`)
    return as
  }
  const stop = async ({ keep = false } = {}) => {
    child.kill()
    await exited
    if (!keep) rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
  return { base, port, dir, call, admin, stop, exited, child, log: () => log }
}

export const PLAN = { name: 'Test Person', email: 't@example.com', landscapes: ['mountains'], month: 'Mar', days: 14, travellers: 2, pace: 'balanced', comfort: 'boutique', journey: 'khumbu' }
