// One price rule, used by the planner on screen and by the server when it saves a request.

/** Shortest and longest trip the planner offers. A tour's own length is always allowed. */
export const dayRange = (journey) => [Math.min(5, journey?.days ?? 5), Math.max(21, journey?.days ?? 21)]

// Prices are in US dollars, Israeli shekels, or both: { usd, ils }, each null when there is none.
// On a tour or a date they are stored as `price` (dollars) and `priceIls`.
const nearest = (n) => (n < 50 ? Math.max(1, Math.round(n)) : Math.round(n / 5) * 5)
/** Works out a missing price from the admin's exchange rate (shekels for one dollar), to the nearest 5. A typed price is never changed. */
export const bothPrices = ({ usd, ils }, perDollar) => ({
  usd: usd || (ils && perDollar ? nearest(ils / perDollar) : null),
  ils: ils || (usd && perDollar ? nearest(usd * perDollar) : null),
})
/** A tour with both prices filled in, also on each date that has a price of its own. */
export const withBoth = (journey, perDollar) => {
  const fill = (x) => {
    const { usd, ils } = bothPrices({ usd: x.price, ils: x.priceIls }, perDollar)
    return { ...x, price: usd, priceIls: ils }
  }
  return { ...fill(journey), departures: (journey.departures || []).map((d) => (d.price || d.priceIls ? fill(d) : d)) }
}
/** "$100 / ₪350", the one there is, or nothing. */
export const money = ({ usd, ils } = {}) => [usd && `$${usd.toLocaleString('en-US')}`, ils && `₪${ils.toLocaleString('en-US')}`].filter(Boolean).join(' / ')
/** The same, for a tour or a date. */
export const moneyOf = (x) => money({ usd: x.price, ils: x.priceIls })
export const times = ({ usd, ils }, n) => ({ usd: usd && usd * n, ils: ils && ils * n })

/**
 * Price per person, in each currency the tour has.
 * - With a departure: that date's price.
 * - At the tour's usual length: the advertised price.
 * - Any other length: the daily rate times the days, to the nearest 10. A day trip has no price for more days.
 * The comfort factor then scales it (1 = the normal price).
 * Null when the tour has no price: then the team answers with one.
 */
export function pricePerPerson({ journey, days, factor = 1, departure = null }) {
  const from = departure && (departure.price || departure.priceIls) ? departure : journey
  if (!from.price && !from.priceIls) return null
  const usual = departure || days === journey.days
  if (!usual && journey.days === 1) return null
  const at = (n) => {
    if (!n) return null
    if (usual) return factor === 1 ? n : Math.round((n * factor) / 10) * 10
    const longer = journey.price && journey.rate ? (n * journey.rate * days) / journey.price : (n * days) / (journey.days || 7)
    return Math.round((longer * factor) / 10) * 10
  }
  return { usd: at(from.price), ils: at(from.priceIls) }
}

/** "7 days", "1 day", or nothing when the length is not set. */
export const lengthOf = (j, words) => (j.days ? `${j.days} ${j.days === 1 ? words.day : words.days}` : '')
/** "from $980 / ₪3,430", the admin's own words such as "Price on request", or "Ask us for the price". */
export const priceOf = (j, words) => (moneyOf(j) ? `${words.from} ${moneyOf(j)}` : j.priceText || words.askPrice)
/** An upcoming tour's price: "$100 / ₪350 per person", the admin's own words, or "Ask us for the price". */
export const upcomingPrice = (t, words) => {
  const price = money({ usd: t.priceUsd, ils: t.priceIls })
  return price ? words.upcoming.perPerson.replaceAll('{price}', price) : t.price || words.tours.askPrice
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const monthOf = (iso) => MONTHS[Number(iso.slice(5, 7)) - 1]
/** "2027-01-16" -> "Saturday, 16 January 2027". With a last day: "16 January 2027 – 18 January 2027". */
export const fullDate = (iso, until = '') => {
  const show = (d, weekday) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric', ...(weekday ? { weekday: 'long' } : {}) })
  return until && until !== iso ? `${show(iso)} – ${show(until)}` : show(iso, true)
}
/** "2027-10-19" -> "19 Oct 2027", without any time zone shifting the day. */
export const showDate = (iso) => `${Number(iso.slice(8, 10))} ${monthOf(iso)} ${iso.slice(0, 4)}`
