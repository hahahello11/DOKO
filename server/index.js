// DOKO Tours & Travel API: content, trip planner, newsletter, accounts and admin.
import 'dotenv/config'
import './start-check.js'
import compression from 'compression'
import express from 'express'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { PROD, siteOrigin, trustProxy } from './config.js'
import { UPLOAD_DIR } from './db.js'
import { scheduleBackups } from './backup.js'
import { createMailer } from './mailer.js'
import { sameOrigin, sessionMiddleware } from './auth.js'
import { pageHandler, robots, sitemap } from './pages.js'
import publicRoutes from './routes/public.js'
import authRoutes from './routes/auth.js'
import accountRoutes from './routes/account.js'
import adminRoutes from './routes/admin.js'

// `npm start` passes --prod: serve the built site and honour the host's PORT.
// In development the API keeps its own port (Vite proxies /api and /uploads to it).
const PORT = Number((PROD ? process.env.PORT : process.env.API_PORT) || 8787)

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', trustProxy())
app.locals.mailer = createMailer()

// Only our own scripts run. Photos and films may come from any https address, because the admin can link to them.
const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "font-src 'self'", "img-src 'self' https: data: blob:", "media-src 'self' https: blob:",
  "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ')
let proxyWarned = false
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    ...(siteOrigin().startsWith('https:') ? { 'Strict-Transport-Security': 'max-age=15552000' } : {}),
  })
  if (PROD && !proxyWarned && !trustProxy() && req.headers['x-forwarded-for']) {
    proxyWarned = true
    console.warn('[setup] Requests arrive through a proxy but TRUST_PROXY is 0, so all visitors share one set of limits. If your host adds one proxy, set TRUST_PROXY=1.')
  }
  next()
})
app.use(compression())

app.use('/api', sameOrigin, sessionMiddleware)
app.use('/api/admin', express.json({ limit: '1mb' }))
app.use('/api', express.json({ limit: '20kb' }))

app.get('/api/health', (_req, res) => res.json({ ok: true, mail: app.locals.mailer.mode }))
app.use('/api', publicRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/account', accountRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api', (_req, res) => res.status(404).json({ ok: false, message: 'Not found' }))

// Uploaded photos and films (admin). Served with a long cache; filenames are random.
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true }), (_req, res) => res.status(404).json({ ok: false, message: 'Not found' }))

// The host's own address (dokotour.onrender.com) shows the same site. Sending it on keeps one address in search results.
app.use((req, res, next) => {
  if (!req.hostname?.endsWith('.onrender.com') || new URL(siteOrigin()).hostname === req.hostname) return next()
  res.redirect(301, siteOrigin() + req.originalUrl)
})

app.get('/robots.txt', robots)
app.get('/sitemap.xml', sitemap)

// --- production: serve the built site ----------------------------------------
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist')
if (PROD) {
  if (!existsSync(path.join(dist, 'index.html'))) {
    console.error('The site has not been built yet. Run: npm run build')
    process.exit(1)
  }
  // Built files carry a fingerprint in their name, so they can be kept for a year.
  app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '1y', immutable: true }), (_req, res) => res.status(404).end())
  app.use(express.static(dist, { maxAge: '1d', index: false }))
  app.get(/.*/, pageHandler(path.join(dist, 'index.html')))
}

// Errors come back as plain sentences, never file paths or stack traces.
const MESSAGES = { 400: 'That request could not be read.', 413: 'That is too long to save. Please shorten it.' }
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500
  if (status >= 500) console.error('[api]', err)
  res.status(status).json({ ok: false, message: status >= 500 ? 'Something went wrong on our side.' : MESSAGES[status] || 'That did not work. Please try again.' })
})

scheduleBackups()
app.listen(PORT, () => console.log(`[api] listening on http://localhost:${PORT} (mail: ${app.locals.mailer.mode})`))
