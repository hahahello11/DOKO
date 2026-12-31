// Visitor accounts (email + password) and the single admin login.
import { Router } from 'express'
import { timingSafeEqual } from 'node:crypto'
import { db, getSite } from '../db.js'
import { siteOrigin } from '../config.js'
import { burnTime, clearRate, rateCount, endSession, hashPassword, newToken, rateLimited, sha256, startSession, verifyPassword } from '../auth.js'
import { EMAIL, line } from '../validate.js'
import { resetEmail } from '../templates.js'
import { checkPassword } from '../../src/lib/password.js'

const r = Router()
const RESET_TTL = 60 * 60 * 1000 // 1 hour
const GENERIC = 'That email and password don\u2019t match an account.'

function passwordProblem(pw) {
  if (typeof pw === 'string' && pw.length > 200) return 'That password is too long.'
  const words = getSite().words.account
  const missing = checkPassword(typeof pw === 'string' ? pw : '').filter((x) => !x.ok)
  return missing.length ? `${words.pwNeeds} ${missing.map((x) => words[x.word]).join(' · ')}` : null
}

const taken = (res) =>
  res.status(409).json({ ok: false, message: 'An account with that email already exists.', errors: { email: 'Already registered. Try signing in instead.' } })
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email })

r.get('/me', (req, res) => {
  const s = req.session
  if (!s) return res.json({ ok: true, user: null, admin: false })
  res.json({ ok: true, user: s.user ? publicUser(s.user) : null, admin: s.role === 'admin' })
})

r.post('/signup', async (req, res) => {
  if (rateLimited(`${req.ip}:signup`, 10, 60 * 60 * 1000)) {
    return res.status(429).json({ ok: false, message: 'Too many sign-ups from here. Please try again later.' })
  }
  const name = line(req.body?.name, 80)
  const email = line(req.body?.email, 160).toLowerCase()
  const password = req.body?.password
  const errors = {}
  if (!name) errors.name = 'Please tell us your name.'
  if (!EMAIL.test(email)) errors.email = 'Enter a valid email address.'
  const pwErr = passwordProblem(password)
  if (pwErr) errors.password = pwErr
  if (Object.keys(errors).length) return res.status(400).json({ ok: false, message: 'Please check the highlighted fields.', errors })

  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) return taken(res)
  const hash = await hashPassword(password)
  // OR IGNORE: a double click can send this twice before the first one is saved.
  const info = db.prepare('INSERT OR IGNORE INTO users (name, email, password_hash) VALUES (?, ?, ?)').run(name, email, hash)
  if (!info.changes) return taken(res)
  const userId = Number(info.lastInsertRowid)
  startSession(res, { userId, role: 'visitor' })
  res.status(201).json({ ok: true, user: { id: userId, name, email } })
})

r.post('/login', async (req, res) => {
  const email = line(req.body?.email, 160).toLowerCase()
  const password = String(req.body?.password ?? '')
  const key = `${req.ip}:login:${email}`
  if (rateLimited(key, 8) || rateLimited(`${req.ip}:login`, 40)) return res.status(429).json({ ok: false, message: 'Too many attempts. Please wait 10 minutes and try again.' })

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
  if (!user) {
    await burnTime(password)
    return res.status(401).json({ ok: false, message: GENERIC })
  }
  if (!(await verifyPassword(password, user.password_hash))) return res.status(401).json({ ok: false, message: GENERIC })
  clearRate(key)
  startSession(res, { userId: user.id, role: 'visitor' })
  res.json({ ok: true, user: publicUser(user) })
})

r.post('/logout', (req, res) => {
  endSession(req, res)
  res.json({ ok: true })
})

// Always answers the same way, so it can't be used to discover who has an account.
r.post('/forgot', async (req, res) => {
  const { mailer } = req.app.locals
  const email = line(req.body?.email, 160).toLowerCase()
  if (rateLimited(`${req.ip}:forgot`, 5)) return res.status(429).json({ ok: false, message: 'Too many requests. Please try again later.' })
  if (!EMAIL.test(email)) return res.status(400).json({ ok: false, message: 'Enter a valid email address.' })

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
  if (user && mailer.ready) {
    const token = newToken()
    db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(user.id)
    db.prepare('INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(sha256(token), user.id, Date.now() + RESET_TTL)
    try {
      await mailer.send({ to: user.email, ...resetEmail(user.name, `${siteOrigin()}/reset#token=${token}`, getSite().emails.reset) })
    } catch (err) {
      console.error('[mail] reset email failed:', err.message)
    }
  }
  res.json({ ok: true, message: 'If that email has an account, a reset link is on its way. It works for one hour.' })
})

r.post('/reset', async (req, res) => {
  const token = String(req.body?.token ?? '')
  const password = req.body?.password
  if (rateLimited(`${req.ip}:reset`, 10)) return res.status(429).json({ ok: false, message: 'Too many attempts. Please try again later.' })
  const row = token && db.prepare('SELECT * FROM password_resets WHERE token_hash = ?').get(sha256(token))
  if (!row || row.expires_at < Date.now()) {
    return res.status(400).json({ ok: false, message: 'This reset link has expired or was already used. Request a new one.' })
  }
  const pwErr = passwordProblem(password)
  if (pwErr) return res.status(400).json({ ok: false, message: pwErr, errors: { password: pwErr } })

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await hashPassword(password), row.user_id)
  db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(row.user_id)
  db.prepare("DELETE FROM sessions WHERE user_id = ? AND role = 'visitor'").run(row.user_id) // sign out elsewhere
  startSession(res, { userId: row.user_id, role: 'visitor' })
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(row.user_id)
  res.json({ ok: true, user: publicUser(user) })
})

// ---- admin --------------------------------------------------------------------
const ADMIN_WINDOW = 15 * 60 * 1000
const ADMIN_WRONG_MAX = 30
r.post('/admin/login', async (req, res) => {
  const email = line(req.body?.email, 160).toLowerCase()
  const password = String(req.body?.password ?? '')
  // Per address, plus a ceiling on wrong guesses from everywhere, which changing address cannot avoid.
  if (rateLimited(`${req.ip}:admin-login`, 5, ADMIN_WINDOW) || rateCount('admin-wrong', ADMIN_WINDOW) >= ADMIN_WRONG_MAX) {
    return res.status(429).json({ ok: false, message: 'Too many attempts. Please wait 15 minutes.' })
  }
  const adminEmail = String(process.env.ADMIN_EMAIL || '').toLowerCase()
  const hash = process.env.ADMIN_PASSWORD_HASH
  if (!adminEmail || !hash) {
    return res.status(503).json({ ok: false, message: 'Admin login is not set up. Add ADMIN_EMAIL and ADMIN_PASSWORD_HASH to .env.' })
  }
  const a = Buffer.from(sha256(email))
  const b = Buffer.from(sha256(adminEmail))
  const emailOk = timingSafeEqual(a, b)
  const pwOk = await verifyPassword(password, hash)
  if (!emailOk || !pwOk) {
    rateLimited('admin-wrong', ADMIN_WRONG_MAX, ADMIN_WINDOW)
    return res.status(401).json({ ok: false, message: 'Those admin details are not right.' })
  }
  clearRate(`${req.ip}:admin-login`)
  startSession(res, { role: 'admin' })
  res.json({ ok: true, admin: true })
})

export default r
