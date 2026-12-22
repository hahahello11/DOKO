// Passwords, sessions and guards. Uses only node:crypto.
import { randomBytes, scrypt as _scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { db } from './db.js'
import { siteOrigin } from './config.js'

const scrypt = promisify(_scrypt)
const KEYLEN = 64
const COOKIE = 'doko_session'
const VISITOR_TTL = 30 * 24 * 3600 * 1000 // 30 days
const ADMIN_TTL = 12 * 3600 * 1000 // 12 hours

export const sha256 = (s) => createHash('sha256').update(s).digest('hex')
export const newToken = () => randomBytes(32).toString('base64url')

// Format: scrypt$<salt b64>$<hash b64>
export async function hashPassword(password) {
  const salt = randomBytes(16)
  const hash = await scrypt(password, salt, KEYLEN)
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`
}

export async function verifyPassword(password, stored) {
  const [algo, saltB64, hashB64] = String(stored || '').split('$')
  if (algo !== 'scrypt' || !saltB64 || !hashB64) return false
  const expected = Buffer.from(hashB64, 'base64')
  const actual = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

// A fixed dummy hash so "unknown email" takes as long as "wrong password".
let dummyHash = null
export async function burnTime(password) {
  dummyHash ||= await hashPassword('not-a-real-password')
  await verifyPassword(password, dummyHash)
}

// ---- rate limiting (in memory) ------------------------------------------------
const hits = new Map()
export function rateLimited(key, max = 5, windowMs = 10 * 60 * 1000) {
  const now = Date.now()
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs)
  list.push(now)
  hits.set(key, list)
  return list.length > max
}
export const clearRate = (key) => hits.delete(key)
/** How many hits a key has in its window, without adding one. */
export const rateCount = (key, windowMs) => (hits.get(key) || []).filter((t) => Date.now() - t < windowMs).length
const LONGEST_WINDOW = 24 * 60 * 60 * 1000

// ---- sessions -------------------------------------------------------------------
function readCookie(req, name) {
  const raw = req.headers.cookie || ''
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) {
      try {
        return decodeURIComponent(v.join('='))
      } catch {
        return null // damaged cookie: treat as signed out
      }
    }
  }
  return null
}

function setCookie(res, value, maxAgeMs) {
  const attrs = [
    `${COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(maxAgeMs / 1000)}`,
  ]
  if (siteOrigin().startsWith('https:')) attrs.push('Secure')
  res.append('Set-Cookie', attrs.join('; '))
}

export function startSession(res, { userId = null, role }) {
  const token = newToken()
  const ttl = role === 'admin' ? ADMIN_TTL : VISITOR_TTL
  db.prepare('INSERT INTO sessions (token_hash, user_id, role, expires_at) VALUES (?, ?, ?, ?)').run(sha256(token), userId, role, Date.now() + ttl)
  setCookie(res, token, ttl)
}

export function endSession(req, res) {
  const token = readCookie(req, COOKIE)
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token))
  setCookie(res, '', 0)
}

// Attaches req.session = { role, user? } when a valid cookie is present.
export function sessionMiddleware(req, _res, next) {
  const token = readCookie(req, COOKIE)
  if (token) {
    const s = db.prepare('SELECT * FROM sessions WHERE token_hash = ?').get(sha256(token))
    if (s && s.expires_at > Date.now()) {
      req.session = { role: s.role, tokenHash: s.token_hash }
      if (s.user_id) req.session.user = db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?').get(s.user_id)
      if (s.role === 'visitor' && !req.session.user) req.session = null
    } else if (s) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(s.token_hash)
    }
  }
  next()
}

export const requireVisitor = (req, res, next) =>
  req.session?.role === 'visitor' ? next() : res.status(401).json({ ok: false, message: 'Please sign in.' })
export const requireAdmin = (req, res, next) =>
  req.session?.role === 'admin' ? next() : res.status(401).json({ ok: false, message: 'Admin sign-in required.' })

// Reject cross-site state changes: the Origin (when sent) must match our host.
export function sameOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  const origin = req.headers.origin || req.headers.referer
  if (!origin) return next() // same-origin fetches from older browsers / curl
  try {
    const host = new URL(origin).host
    const allowed = [req.headers.host, new URL(siteOrigin()).host]
    if (allowed.includes(host)) return next()
  } catch {
    /* fall through */
  }
  res.status(403).json({ ok: false, message: 'Cross-site request blocked.' })
}

// Periodic cleanup of expired sessions and reset tokens.
setInterval(() => {
  const now = Date.now()
  for (const [key, list] of hits) if (now - list.at(-1) > LONGEST_WINDOW) hits.delete(key)
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now)
  db.prepare('DELETE FROM password_resets WHERE expires_at < ?').run(now)
}, 60 * 60 * 1000).unref()
