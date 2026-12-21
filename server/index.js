// DOKO Tours & Travels API: content, trip planner, newsletter, accounts and admin.
import 'dotenv/config'
import express from 'express'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { getSite, UPLOAD_DIR } from './db.js'
import { createMailer } from './mailer.js'
import { sameOrigin, sessionMiddleware } from './auth.js'
import publicRoutes from './routes/public.js'
import authRoutes from './routes/auth.js'
import accountRoutes from './routes/account.js'
import adminRoutes from './routes/admin.js'

// `npm start` passes --prod: serve the built site and honour the host's PORT.
// In development the API keeps its own port (Vite proxies /api and /uploads to it).
const PROD = process.argv.includes('--prod')
const PORT = Number((PROD ? process.env.PORT : process.env.API_PORT) || 8787)

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1)
app.locals.mailer = createMailer()

app.use('/api', sameOrigin, sessionMiddleware)
app.use('/api/admin', express.json({ limit: '300kb' }))
app.use('/api', express.json({ limit: '20kb' }))

app.get('/api/health', (_req, res) => res.json({ ok: true, mail: app.locals.mailer.mode }))
app.use('/api', publicRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/account', accountRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api', (_req, res) => res.status(404).json({ ok: false, message: 'Not found' }))

// Uploaded photos (admin). Served with a long cache; filenames are random.
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true, fallthrough: false }))

// Errors (bad JSON, upload too large, etc.) come back as JSON, never stack traces.
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500
  if (status >= 500) console.error('[api]', err)
  res.status(status).json({ ok: false, message: status >= 500 ? 'Something went wrong on our side.' : err.message })
})

// --- production: serve the built site ----------------------------------------
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist')
if (PROD && existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '7d', index: false }))
  // Put the admin's search-engine title and description into the page itself.
  const page = readFileSync(path.join(dist, 'index.html'), 'utf8')
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  app.get(/^(?!\/api|\/uploads).*/, (_req, res) => {
    const { seo } = getSite()
    res.set('Cache-Control', 'no-cache')
    res.type('html').send(
      page
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(seo.title)}</title>`)
        .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(seo.description)}$2`),
    )
  })
}

app.listen(PORT, () => console.log(`[api] listening on http://localhost:${PORT} (mail: ${app.locals.mailer.mode})`))
