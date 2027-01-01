// Page addresses, shared by the browser and the server. No browser APIs in here.
export const tourPath = (slug) => `/tours/${slug}`

export const PAGES = ['tours', 'services', 'visa', 'about', 'contact', 'faq', 'terms', 'privacy', 'login', 'signup', 'forgot', 'reset', 'account', 'admin']
/** Pages that search engines should leave alone. */
export const PRIVATE_PAGES = ['login', 'signup', 'forgot', 'reset', 'account', 'admin']

export function matchRoute(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/'
  if (p === '/') return { name: 'home' }
  const tour = p.match(/^\/tours\/([a-z0-9-]+)$/)
  if (tour) return { name: 'journey', slug: tour[1] }
  const n = p.slice(1)
  return PAGES.includes(n) ? { name: n } : { name: 'missing' }
}

/** Addresses used to look like "/#/journey/khumbu". Returns today's address, or null. */
export function legacyPath(hash) {
  if (!hash.startsWith('#/')) return null
  const [path, query = ''] = hash.slice(1).split('?')
  const token = path === '/reset' && new URLSearchParams(query).get('token')
  if (token) return `/reset#token=${token}`
  return path.replace(/^\/journey\//, '/tours/') + (query ? `?${query}` : '')
}

/** Name and description of a page, the same whether the server or the browser sets them. */
export function describePage(route, { site, journeys }) {
  const { seo, brand, words, pages } = site
  const named = (name, description, title) => ({ name, title: `${title || name} | ${brand.name}`, description: description || seo.description })
  if (route.name === 'home') return { name: '', title: seo.title, description: seo.description }
  if (route.name === 'journey') {
    const j = journeys.find((x) => x.slug === route.slug)
    if (!j) return { ...named(pages.notFound.title), missing: true }
    const short = j.summary.length > 160 ? `${j.summary.slice(0, 157).replace(/\s+\S*$/, '')}…` : j.summary
    const title = seo.tour.replaceAll('{place}', j.place).replaceAll('{title}', j.title).replaceAll('{region}', j.region)
    return { ...named(j.place, short, title), journey: j }
  }
  if (route.name === 'missing') return { ...named(pages.notFound.title), missing: true }
  if (route.name === 'admin') return named('Admin')
  if (route.name === 'account') return named(words.menu.myTrips)
  const own = seo.pages[route.name]
  return named(route.name === 'tours' ? words.menu.allTours : words.account[route.name] || words.menu[route.name], own?.description || pages[route.name]?.intro, own?.title)
}
