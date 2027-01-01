// The page the browser first receives: the right title, description and status for each
// address, plus the site content, so nothing has to be fetched before the page can draw.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describePage, matchRoute, PAGES, PRIVATE_PAGES, tourPath } from '../src/lib/routes.js'
import { img } from '../src/lib/media.js'
import { publicContent } from './db.js'
import { siteOrigin } from './config.js'
import { pageText } from './page-text.js'
import { searchData } from './search-data.js'

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// Inside a <script> only "<" can end the element early.
const json = (x) => JSON.stringify(x).replace(/</g, '\\u003c')
const absolute = (url) => (url.startsWith('/') ? siteOrigin() + url : url)

function describe(route, content) {
  const page = describePage(route, content)
  const j = page.journey
  const image = absolute(img(j ? j.image : content.site.hero.poster, 1200, 630))
  const hidden = page.missing || PRIVATE_PAGES.includes(route.name)
  return { ...page, image, alt: j ? j.alt : content.site.brand.name, hidden, data: hidden ? null : searchData(route, page, content, image) }
}

// Which file draws each page. App.jsx loads the same ones on demand.
const SOURCE = {
  home: 'components/Home', journey: 'components/TourDetail', tours: 'components/Tours', services: 'components/Enquiry', visa: 'components/Visa', account: 'components/Account',
  login: 'components/AuthPage', signup: 'components/AuthPage', forgot: 'components/AuthPage', reset: 'components/AuthPage',
  about: 'components/InfoPages', contact: 'components/InfoPages', faq: 'components/InfoPages', terms: 'components/InfoPages', privacy: 'components/InfoPages', admin: 'admin/Admin',
}

/** Links that make the browser fetch a page's code at once, not after the main script has run. */
function preloader(manifestFile) {
  if (!existsSync(manifestFile)) return () => []
  const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'))
  return (name) => {
    const files = new Set()
    const add = (key) => {
      const m = manifest[key]
      if (!m || m.isEntry || files.has(m.file)) return
      files.add(m.file)
      m.imports?.forEach(add)
    }
    add(`src/${SOURCE[name]}.jsx`)
    return [...files].map((f) => `<link rel="modulepreload" href="/${f}" />`)
  }
}

/** The first photo on screen. Must ask for the same sizes as Hero.jsx. */
const firstPhoto = (route, site) =>
  route.name !== 'home' || !site.hero.poster
    ? []
    : [[900, '(max-width: 767px)'], [1920, '(min-width: 768px)']].map(([w, media]) => `<link rel="preload" as="image" fetchpriority="high" media="${media}" href="${esc(img(site.hero.poster, w))}" />`)

export function pageHandler(file) {
  const template = readFileSync(file, 'utf8')
  const preload = preloader(path.join(path.dirname(file), '.vite/manifest.json'))
  return (req, res) => {
    const route = matchRoute(req.path)
    const content = publicContent()
    const moved = route.name === 'journey' && content.redirects[route.slug]
    if (moved) return res.redirect(301, tourPath(moved))

    const d = describe(route, content)
    const { seo } = content.site
    const url = siteOrigin() + (req.path.replace(/\/+$/, '') || '/')
    const head = [
      ...firstPhoto(route, content.site),
      ...preload(d.missing ? 'missing' : route.name),
      `<link rel="canonical" href="${esc(url)}" />`,
      d.hidden ? '<meta name="robots" content="noindex" />' : '<meta name="robots" content="max-image-preview:large" />',
      seo.google && `<meta name="google-site-verification" content="${esc(seo.google)}" />`,
      seo.bing && `<meta name="msvalidate.01" content="${esc(seo.bing)}" />`,
      `<meta property="og:site_name" content="${esc(content.site.brand.name)}" />`,
      `<meta property="og:title" content="${esc(d.title)}" />`,
      `<meta property="og:description" content="${esc(d.description)}" />`,
      `<meta property="og:image" content="${esc(d.image)}" />`,
      `<meta property="og:image:alt" content="${esc(d.alt)}" />`,
      `<meta property="og:url" content="${esc(url)}" />`,
      '<meta property="og:type" content="website" />',
      '<meta name="twitter:card" content="summary_large_image" />',
      d.data ? `<script type="application/ld+json">${json(d.data)}</script>` : '',
      route.name === 'admin' ? '' : `<script type="application/json" id="content">${json(content)}</script>`,
    ].filter(Boolean).join('\n    ')

    res.status(d.missing ? 404 : 200).set('Cache-Control', 'no-cache').type('html').send(
      template
        .replace('<html lang="en">', `<html lang="en" data-look="${content.site.brand.look}">`)
        .replace('/favicon.svg', content.site.brand.look === 'raspberry' ? '/favicon-raspberry.svg' : '/favicon.svg')
        .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(d.title)}</title>`)
        .replace(/(<meta name="description" content=")[^"]*(")/, (_m, a, b) => a + esc(d.description) + b)
        .replace('</head>', () => `  ${head}\n  </head>`)
        .replace('<div id="root"></div>', () => `<div id="root">${d.hidden ? '' : pageText(route, d, content)}</div>`),
    )
  }
}

export function sitemap(_req, res) {
  const { journeys } = publicContent()
  const paths = ['/', ...PAGES.filter((p) => !PRIVATE_PAGES.includes(p)).map((p) => `/${p}`), ...journeys.map((j) => tourPath(j.slug))]
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${esc(siteOrigin() + p)}</loc></url>`).join('\n')}\n</urlset>\n`,
  )
}

export const robots = (_req, res) =>
  res.type('text/plain').send(`User-agent: *\nDisallow: /api/\nDisallow: /admin\nDisallow: /account\n\nSitemap: ${siteOrigin()}/sitemap.xml\n`)
