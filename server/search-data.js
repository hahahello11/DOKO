// What the pages tell search engines about the company and its tours (schema.org).
// Everything comes from the admin. Nothing here says more than a visitor can read on the page.
import { siteOrigin } from './config.js'
import { tourPath } from '../src/lib/routes.js'

const drop = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v && (!Array.isArray(v) || v.length)))

/** "Yesud ha-Ma’ala St 27, Tel Aviv" in Tel Aviv: the street is what comes before the town. */
function address({ address: full, city, country }) {
  if (!full && !city) return null
  const street = (full || '').split(',').map((x) => x.trim()).filter((x) => x && x !== city).join(', ')
  return drop({ '@type': 'PostalAddress', streetAddress: street, addressLocality: city, addressCountry: country })
}

const company = () => ({ '@id': `${siteOrigin()}/#company` })

function agency({ site }, image) {
  const { brand, pages } = site
  const main = pages.contact.offices.find((o) => o.main) || pages.contact.offices[0]
  const others = pages.contact.offices.filter((o) => o !== main)
  return drop({
    '@type': 'TravelAgency', ...company(), name: brand.name, alternateName: brand.loaderName, url: `${siteOrigin()}/`, description: site.seo.description,
    logo: `${siteOrigin()}/apple-touch-icon.png`, image, telephone: brand.phone, email: brand.email, address: main && address(main), sameAs: brand.facebook && [brand.facebook],
    department: others.map((o) => drop({ '@type': 'TravelAgency', name: `${brand.name}, ${o.city || o.country}`, url: `${siteOrigin()}/contact`, image, telephone: o.phone, email: o.email, address: address(o) })),
  })
}

const trail = (steps) => ({
  '@type': 'BreadcrumbList',
  itemListElement: steps.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: siteOrigin() + path })),
})

export function searchData(route, page, content, image) {
  const { site } = content
  const { brand, words } = site
  const graph = []
  if (route.name === 'home') {
    graph.push({ '@type': 'WebSite', '@id': `${siteOrigin()}/#website`, url: `${siteOrigin()}/`, name: brand.name, alternateName: [brand.loaderName, new URL(siteOrigin()).hostname], publisher: company() })
  }
  if (['home', 'contact', 'about'].includes(route.name)) graph.push(agency(content, image))
  const j = page.journey
  if (j) {
    const url = siteOrigin() + tourPath(j.slug)
    graph.push(drop({
      '@type': 'TouristTrip', name: `${j.place}: ${j.title}`, description: j.summary, image, url, provider: { '@type': 'TravelAgency', ...company(), name: brand.name, url: `${siteOrigin()}/` },
      itinerary: { '@type': 'ItemList', itemListElement: j.itinerary.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: d.title })) },
      offers: [['USD', j.price], ['ILS', j.priceIls]].filter(([, price]) => price).map(([priceCurrency, price]) => ({ '@type': 'Offer', price, priceCurrency, url })),
    }))
    graph.push(trail([[brand.short, '/'], [words.menu.allTours, '/tours'], [j.place, tourPath(j.slug)]]))
  } else if (route.name !== 'home' && page.name) graph.push(trail([[brand.short, '/'], [page.name, `/${route.name}`]]))
  return { '@context': 'https://schema.org', '@graph': graph }
}
