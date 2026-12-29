// One price rule, used by the planner on screen and by the server when it saves a request.

/** Shortest and longest trip the planner offers. A tour's own length is always allowed. */
export const dayRange = (journey) => [Math.min(5, journey?.days ?? 5), Math.max(21, journey?.days ?? 21)]

/**
 * Price per person.
 * - With a departure: that date's price.
 * - At the tour's usual length: the advertised price.
 * - Any other length: the daily rate times the days, to the nearest $10.
 * The comfort factor then scales it (1 = the normal price).
 */
export function pricePerPerson({ journey, days, factor = 1, departure = null }) {
  const base = departure ? (departure.price ?? journey.price) : days === journey.days ? journey.price : null
  if (base !== null) return factor === 1 ? base : Math.round((base * factor) / 10) * 10
  return Math.round((journey.rate * days * factor) / 10) * 10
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
