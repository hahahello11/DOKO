import { money, showDate } from '../src/lib/estimate.js'
import { waLink } from '../src/lib/whatsapp.js'
import { getSite } from './db.js'

// Email bodies. Wording for visitors comes from the admin (Site content, Emails). Everything user-supplied is HTML-escaped.
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
// A name typed into a form ends up in an email to someone, so links and long texts are not used as names.
const firstName = (name) => {
  const first = String(name).trim().split(/\s+/)[0] || ''
  return first && first.length <= 30 && !/[/:@.\d]/.test(first) ? first : 'traveller'
}
const fill = (text, d) => text.replaceAll('{name}', firstName(d.name || '')).replaceAll('{place}', d.journey?.place || '').replaceAll('{ref}', d.ref || '')

function rows(d) {
  const each = money({ usd: d.perPerson, ils: d.perPersonIls })
  return [
    ['Journey', `${d.journey.title} (${d.journey.place}, ${d.journey.region})`],
    ['Landscapes', d.landscapes.join(', ')],
    ...(d.departure ? [['Departure', showDate(d.departure)]] : [['Month', d.month]]),
    ['Length', d.days === 1 ? '1 day' : `${d.days} days`],
    ['Travellers', String(d.travellers)],
    ['Pace', d.pace],
    ['Comfort', d.comfort],
    each ? ['Estimate', `${each} per person, ${money({ usd: d.total, ils: d.totalIls })} total`] : ['Price', (d.days === d.journey.days && d.journey.priceText) || 'To be confirmed'],
    ...viaWhatsApp(d),
  ]
}

const layout = (title, inner, { brand, words } = getSite()) => `<!doctype html><html><body style="margin:0;background:#f6f1e7;font-family:Helvetica,Arial,sans-serif;color:#102a2a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fbf8f2">
<tr><td style="background:#072626;color:#f6f1e7;padding:24px 32px;font-size:12px;letter-spacing:4px;font-weight:bold">${esc(brand.short)}&nbsp;&nbsp;<span style="color:#7fcfc8;font-weight:normal;letter-spacing:2px">${esc(words.menu.tagline)}</span></td></tr>
<tr><td style="padding:32px">
<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:30px;line-height:1.15;margin:0 0 16px">${title}</h1>
${inner}
</td></tr></table></td></tr></table></body></html>`

const viaWhatsApp = (d) => (d.channel === 'whatsapp' ? [['Reply on', 'WhatsApp']] : [])

const table = (d) => tableOf(rows(d))

const tableOf = (list) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e9e0cd;margin:20px 0">${list
    .map(([k, v]) => `<tr><td style="padding:10px 0;border-bottom:1px solid #e9e0cd;color:#4a5f5c;font-size:14px;width:120px">${k}</td><td style="padding:10px 0;border-bottom:1px solid #e9e0cd;font-size:14px">${esc(v)}</td></tr>`)
    .join('')}</table>`

const textRows = (d) => rows(d).map(([k, v]) => `${k}: ${v}`).join('\n')

export function ownerEmail(d) {
  const notes = d.notes ? `<p style="font-size:14px;color:#4a5f5c;margin:0 0 4px">Notes</p><p style="font-size:15px;white-space:pre-wrap;margin:0">${esc(d.notes)}</p>` : ''
  return {
    subject: `New trip request ${d.ref}: ${d.journey.place}, ${d.month}, ${d.travellers} pax`,
    html: layout(
      `New trip request from ${esc(d.name)}`,
      `<p style="font-size:15px;margin:0">Reply to this email to reach <a href="mailto:${esc(d.email)}" style="color:#0b7375">${esc(d.email)}</a>. Reference ${d.ref}.</p>${table(d)}${notes}`,
    ),
    text: `New trip request ${d.ref}\nFrom: ${d.name} <${d.email}>\n\n${textRows(d)}\n\nNotes:\n${d.notes || '(none)'}`,
  }
}

export function travellerEmail(d, words) {
  return {
    subject: fill(words.subject, d),
    html: layout(
      `Thank you, ${esc(firstName(d.name))}.`,
      `<p style="font-size:15px;line-height:1.6;margin:0">${esc(fill(words.text, d))}</p>${table(d)}
<p style="font-size:13px;line-height:1.6;color:#4a5f5c;margin:0">${esc(fill(words.note, d))} Reference ${d.ref}.</p>`,
    ),
    text: `Thank you, ${firstName(d.name)}.\n\n${fill(words.text, d)}\n\n${textRows(d)}\n\n${fill(words.note, d)} Reference ${d.ref}.`,
  }
}

const enquiryRows = (d) => [['About', d.label], ...d.answers, ...viaWhatsApp(d), ...(d.phone ? [['Phone', d.phone]] : []), ...(d.message ? [['Message', d.message]] : [])]

export function enquiryNotice(d) {
  const list = enquiryRows(d)
  return {
    subject: `New enquiry ${d.ref}: ${d.label}`,
    html: layout(
      `New enquiry from ${esc(d.name)}`,
      `<p style="font-size:15px;margin:0">Reply to this email to reach <a href="mailto:${esc(d.email)}" style="color:#0b7375">${esc(d.email)}</a>. Reference ${d.ref}.</p>${tableOf(list)}`,
    ),
    text: `New enquiry ${d.ref}\nFrom: ${d.name} <${d.email}>\n\n${list.map(([k, v]) => `${k}: ${v}`).join('\n')}`,
  }
}

// Repeats nothing the visitor typed: anyone can enter someone else's address.
export function enquiryConfirmation(d, words) {
  return {
    subject: fill(words.subject, d),
    html: layout(
      `Thank you, ${esc(firstName(d.name))}.`,
      `<p style="font-size:15px;line-height:1.6;margin:0">${esc(fill(words.text, d))}</p>${tableOf([['About', d.label], ['Reference', d.ref]])}
<p style="font-size:13px;line-height:1.6;color:#4a5f5c;margin:0">${esc(fill(words.note, d))}</p>`,
    ),
    text: `Thank you, ${firstName(d.name)}.\n\n${fill(words.text, d)}\n\nAbout: ${d.label}\nReference: ${d.ref}\n\n${fill(words.note, d)}`,
  }
}

/** The message a visitor sends us on WhatsApp: the same details as the email to the owner. */
function whatsAppMessage(d, { brand, words }, lines) {
  if (d.channel !== 'whatsapp') return {}
  const text = `${fill(words.whatsapp.hello, d)}\n\n${lines}`
  return { whatsapp: waLink(brand.whatsapp, text.length > 1500 ? `${Array.from(text).slice(0, 1500).join('')}…` : text) }
}
const without = (list) => list.filter(([k]) => k !== 'Reply on').map(([k, v]) => `${k}: ${v}`).join('\n')
export const planWhatsApp = (d, site) => whatsAppMessage(d, site, without([...rows(d), ...(d.notes ? [['Notes', d.notes]] : [])]))
export const enquiryWhatsApp = (d, site) => whatsAppMessage(d, site, without(enquiryRows(d)))

export function storyNotice(d) {
  const list = [['Trip', d.trip], ['Story', d.quote]]
  return {
    subject: `New story to approve, from ${d.name}`,
    html: layout(
      `New story from ${esc(d.name)}`,
      `<p style="font-size:15px;margin:0">It is not on the website yet. Open “To approve” in the admin to approve or delete it. Reply to this email to reach <a href="mailto:${esc(d.email)}" style="color:#0b7375">${esc(d.email)}</a>.</p>${tableOf(list)}`,
    ),
    text: `New story from ${d.name} <${d.email}>\nIt is not on the website yet. Open “To approve” in the admin to approve or delete it.\n\nTrip: ${d.trip}\n\n${d.quote}`,
  }
}

export function subscriberNotice(email) {
  const when = new Date().toUTCString()
  return {
    subject: `New newsletter signup: ${email}`,
    html: layout(
      'New newsletter signup',
      `<p style="font-size:15px;margin:0"><a href="mailto:${esc(email)}" style="color:#0b7375">${esc(email)}</a> asked to receive Field Notes.</p>
<p style="font-size:13px;color:#4a5f5c;margin:16px 0 0">Signed up ${esc(when)}. They are saved under Newsletter in the admin.</p>`,
    ),
    text: `New newsletter signup\n\n${email}\nSigned up ${when}`,
  }
}

export function resetEmail(name, link, words) {
  const d = { name }
  return {
    subject: fill(words.subject, d),
    html: layout(
      `Hello ${esc(firstName(name))},`,
      `<p style="font-size:15px;line-height:1.6;margin:0">${esc(fill(words.text, d))}</p>
<p style="margin:28px 0"><a href="${esc(link)}" style="background:#0b3a3a;color:#f6f1e7;text-decoration:none;padding:14px 24px;font-weight:bold;display:inline-block">${esc(words.button)}</a></p>
<p style="font-size:13px;line-height:1.6;color:#4a5f5c;margin:0">${esc(fill(words.note, d))}</p>`,
    ),
    text: `Hello ${firstName(name)},\n\n${fill(words.text, d)}\n\n${link}\n\n${fill(words.note, d)}`,
  }
}
