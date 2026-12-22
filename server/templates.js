// Email bodies. Everything user-supplied is HTML-escaped.
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const money = (n) => `$${n.toLocaleString('en-US')}`
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

function rows(d) {
  return [
    ['Journey', `${d.journey.title} (${d.journey.place}, ${d.journey.region})`],
    ['Landscapes', d.landscapes.join(', ')],
    ['Month', d.month],
    ['Length', `${d.days} days`],
    ['Travellers', String(d.travellers)],
    ['Pace', cap(d.pace)],
    ['Comfort', cap(d.comfort)],
    ['Estimate', `${money(d.perPerson)} per person, ${money(d.total)} total`],
  ]
}

const layout = (title, inner) => `<!doctype html><html><body style="margin:0;background:#f6f1e7;font-family:Helvetica,Arial,sans-serif;color:#102a2a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fbf8f2">
<tr><td style="background:#072626;color:#f6f1e7;padding:24px 32px;font-size:12px;letter-spacing:4px;font-weight:bold">DOKO&nbsp;&nbsp;<span style="color:#7fcfc8;font-weight:normal;letter-spacing:2px">TOURS &amp; TRAVELS</span></td></tr>
<tr><td style="padding:32px">
<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:30px;line-height:1.15;margin:0 0 16px">${title}</h1>
${inner}
</td></tr></table></td></tr></table></body></html>`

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

export function travellerEmail(d) {
  const first = d.name.split(' ')[0]
  return {
    subject: `Your ${d.journey.place} journey request (${d.ref})`,
    html: layout(
      `Thank you, ${esc(first)}.`,
      `<p style="font-size:15px;line-height:1.6;margin:0">We've received your request. A trip designer who has walked ${esc(d.journey.place)} will reply within one working day with a first draft of your itinerary.</p>${table(d)}
<p style="font-size:13px;line-height:1.6;color:#4a5f5c;margin:0">The estimate is a guide only and will be confirmed in your itinerary. Reply to this email if anything needs changing. Reference ${d.ref}.</p>`,
    ),
    text: `Thank you, ${first}.\n\nWe've received your request. A trip designer will reply within one working day with a first draft of your itinerary.\n\n${textRows(d)}\n\nThe estimate is a guide only. Reference ${d.ref}.`,
  }
}

const enquiryRows = (d) => [['About', d.label], ...d.answers, ...(d.phone ? [['Phone', d.phone]] : []), ...(d.message ? [['Message', d.message]] : [])]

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

export function enquiryConfirmation(d) {
  const first = d.name.split(' ')[0]
  const list = enquiryRows(d)
  return {
    subject: `We have your enquiry (${d.ref})`,
    html: layout(
      `Thank you, ${esc(first)}.`,
      `<p style="font-size:15px;line-height:1.6;margin:0">We have your enquiry and will reply soon. Nothing has been booked or charged.</p>${tableOf(list)}
<p style="font-size:13px;line-height:1.6;color:#4a5f5c;margin:0">Reply to this email if anything needs changing. Reference ${d.ref}.</p>`,
    ),
    text: `Thank you, ${first}.\n\nWe have your enquiry and will reply soon. Nothing has been booked or charged.\n\n${list.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nReference ${d.ref}.`,
  }
}

export function subscriberNotice(email) {
  const when = new Date().toUTCString()
  return {
    subject: `New newsletter signup: ${email}`,
    html: layout(
      'New newsletter signup',
      `<p style="font-size:15px;margin:0"><a href="mailto:${esc(email)}" style="color:#0b7375">${esc(email)}</a> asked to receive Field Notes.</p>
<p style="font-size:13px;color:#4a5f5c;margin:16px 0 0">Signed up ${esc(when)}. Add them to your mailing list.</p>`,
    ),
    text: `New newsletter signup\n\n${email}\nSigned up ${when}`,
  }
}

export function resetEmail(name, link) {
  const first = String(name).split(' ')[0]
  return {
    subject: 'Reset your DOKO password',
    html: layout(
      `Hello ${esc(first)},`,
      `<p style="font-size:15px;line-height:1.6;margin:0">Someone asked to reset the password for your DOKO account. If it was you, use the button below. The link works for one hour.</p>
<p style="margin:28px 0"><a href="${esc(link)}" style="background:#0b3a3a;color:#f6f1e7;text-decoration:none;padding:14px 24px;border-radius:999px;font-weight:bold;display:inline-block">Choose a new password</a></p>
<p style="font-size:13px;line-height:1.6;color:#4a5f5c;margin:0">If you didn't ask for this, you can ignore this email. Your password won't change.</p>`,
    ),
    text: `Hello ${first},\n\nReset your DOKO password (link works for one hour):\n${link}\n\nIf you didn't ask for this, ignore this email.`,
  }
}
