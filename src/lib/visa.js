// The visa checker's rules, shared by the browser and the server.

/** What the admin can say about a trip. The wording is in site.js (words.visa). */
export const VISA_KINDS = ['none', 'online', 'arrival', 'visa']

const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()

/** The rule for one reason if there is one, otherwise the rule for any reason. */
export function findRule(rules, { from, to, purpose }) {
  const pair = rules.filter((r) => same(r.from, from) && same(r.to, to))
  return pair.find((r) => r.purpose && r.purpose === purpose) || pair.find((r) => !r.purpose) || null
}

export const unique = (list) => list.filter((x, i) => x && list.findIndex((y) => same(x, y)) === i)
export const isSame = same

/** Visitors only ever receive confirmed answers. For the rest, just the two countries. */
export const publicRules = (rules) =>
  rules.map((r) => (r.confirmed ? r : { from: r.from, to: r.to, purpose: r.purpose, confirmed: false }))
