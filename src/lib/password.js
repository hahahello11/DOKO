// What a visitor's password needs. The sign-up page and the server share this list.
// Each `word` is a line of wording the admin can change (words.account).
const RULES = [
  { word: 'pwLength', ok: (pw) => pw.length >= 8 },
  { word: 'pwNumber', ok: (pw) => /\p{N}/u.test(pw) },
  { word: 'pwCapital', ok: (pw) => /\p{Lu}/u.test(pw) },
  { word: 'pwSymbol', ok: (pw) => /[^\p{L}\p{N}\s]/u.test(pw) },
]
/** Every rule, with whether this password meets it. */
export const checkPassword = (pw) => RULES.map(({ word, ok }) => ({ word, ok: ok(pw) }))
