// WhatsApp links. Shared by the browser and the server.

/** "+972 52-123 4567" -> "972521234567". */
const digits = (number) => String(number ?? '').replace(/[\s().-]/g, '').replace(/^(\+|00)/, '')

/** Opens a chat with the business, with a message ready to send. Empty when the number can't be used. */
export function waLink(number, text = '') {
  const d = digits(number)
  if (!/^[1-9]\d{7,14}$/.test(d)) return ''
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

/** How visitors may send a request, as set in the admin. The first one is chosen to begin with. */
export function sendWays({ whatsapp, contactBy }) {
  if (contactBy === 'email' || !waLink(whatsapp)) return ['email']
  return contactBy === 'whatsapp' ? ['whatsapp'] : ['email', 'whatsapp']
}
