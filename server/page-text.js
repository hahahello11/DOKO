// The words of each page as plain HTML, sent with the page itself. Search engines and link readers can use them
// before any script runs, and so can visitors without JavaScript. The site then draws itself in the same place.
// Visitors' reviews are left out: they belong to the slideshow, not to a description of the company.
import { fillCount } from '../src/data/site.js'
import { fullDate, lengthOf, moneyOf, priceOf, showDate, upcomingPrice } from '../src/lib/estimate.js'
import { tourPath } from '../src/lib/routes.js'

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const el = (tag, text) => (text ? `<${tag}>${esc(text)}</${tag}>` : '')
const list = (items) => (items.length ? `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>` : '')
const link = (to, text) => `<a href="${esc(to)}">${esc(text)}</a>`
const heading = (h) => `${h.before}${h.accent}${h.after}`.replace(/\s+/g, ' ').trim()

/** The admin's long texts: "## " is a heading, "- " a list item, anything else a paragraph. */
const prose = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean)
  .map((l) => (l.startsWith('## ') ? el('h2', l.slice(3)) : l.startsWith('- ') ? list([esc(l.slice(2))]) : el('p', l))).join('')

const tourList = ({ journeys, site }) => list(journeys.map((j) =>
  `${link(tourPath(j.slug), `${j.place}: ${j.title}`)}, ${esc([j.region, lengthOf(j, site.words.tours), priceOf(j, site.words.tours)].filter(Boolean).join(', '))}. ${esc(j.summary)}`))

const offices = ({ site }) => {
  const all = site.pages.contact.offices
  return all.length ? el('h2', site.words.enquiry.offices) + list(all.map((o) => esc([o.country || o.city, o.name, o.address || o.city, o.phone, o.email].filter(Boolean).join(', ')))) : ''
}

const tour = (j, { site }) => {
  const { tourPage: w, tours } = site.words
  const dates = j.departures.filter((d) => d.status !== 'soldout').map((d) => esc([showDate(d.date), moneyOf(d)].filter(Boolean).join(', ')))
  return el('p', `${j.region}, ${j.place}`) + el('h1', j.title) + el('p', j.kicker) + el('p', j.summary)
    + list([[w.duration, lengthOf(j, tours)], [w.level, j.level], [w.group, j.group], [w.price, priceOf(j, tours)]].filter(([, v]) => v).map(([k, v]) => `${esc(k)}: ${esc(v)}`))
    + el('h2', w.itinerary) + j.itinerary.map((d) => el('h3', d.title) + el('p', d.text)).join('')
    + (j.includes.length ? el('h2', w.included) + list(j.includes.map(esc)) : '')
    + (dates.length ? el('h2', w.departures) + list(dates) : '')
}

const PAGE = {
  home: (c) => {
    const { hero, sections, words, pages } = c.site
    return el('h1', [hero.line1, hero.line2, hero.line3].filter(Boolean).join(' ')) + el('p', fillCount(hero.subtitle, c.homeCount)) + el('p', c.site.seo.description)
      + (c.upcoming.length && sections.upcoming.show ? el('h2', heading(sections.upcoming)) + c.upcoming.map((t) =>
        el('h3', t.title) + el('p', [t.place, fullDate(t.date, t.until), upcomingPrice(t, c.site.words)].filter(Boolean).join(', ')) + el('p', t.text)).join('') : '')
      + el('h2', words.menu.allTours) + tourList(c) + el('h2', words.menu.visa) + el('p', pages.visa.intro) + el('h2', words.menu.services)
      + list(pages.services.items.map((x) => `${esc(x.label)}. ${esc(x.text)}`)) + offices(c)
  },
  tours: (c) => el('h1', heading(c.site.pages.tours)) + el('p', c.site.pages.tours.intro) + tourList(c),
  services: ({ site }) => list(site.pages.services.items.map((x) => `${esc(x.label)}. ${esc(x.text)}`)),
  visa: ({ site }) => el('h2', site.pages.visa.stepsTitle) + site.pages.visa.steps.map((x) => el('h3', x.title) + el('p', x.text)).join(''),
  about: ({ site }) => prose(site.pages.about.body),
  contact: (c) => list([c.site.brand.email, c.site.brand.phone].filter(Boolean).map(esc)) + offices(c),
  faq: ({ site }) => site.pages.faq.questions.map((x) => el('h2', x.q) + el('p', x.a)).join(''),
  terms: ({ site }) => prose(site.pages.terms.body),
  privacy: ({ site }) => prose(site.pages.privacy.body),
}

const MENU = ['tours', 'visa', 'services', 'about', 'contact', 'faq', 'terms', 'privacy']

/** The text of a page, or nothing for the pages search engines leave alone. */
export function pageText(route, page, content) {
  if (!page.journey && !PAGE[route.name]) return ''
  const { pages, words, brand } = content.site
  const c = { ...content, homeCount: content.journeys.filter((j) => j.onHome !== false).length }
  const own = ['home', 'tours'].includes(route.name) || page.journey ? '' : el('h1', pages[route.name].title) + el('p', pages[route.name].intro)
  const nav = list([link('/', brand.name), ...MENU.map((p) => link(`/${p}`, p === 'tours' ? words.menu.allTours : words.menu[p]))])
  const hide = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'
  return `<div id="page-text" style="${hide}"><main>${own}${page.journey ? tour(page.journey, c) : PAGE[route.name](c)}</main><nav>${nav}</nav></div>`
    + '<noscript><style>#page-text{position:static!important;width:auto!important;height:auto!important;clip-path:none!important;max-width:44rem;margin:0 auto;padding:2rem 1.25rem}</style></noscript>'
}
