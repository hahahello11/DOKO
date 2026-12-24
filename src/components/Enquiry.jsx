// The enquiry form (flights, hotels, car, visa, insurance, general) and the Services page.
import { useEffect, useRef, useState } from 'react'
import { enquiryFields } from '../data/options'
import { api } from '../lib/api'
import { navigate } from '../lib/nav'
import { useAuth, useContent } from '../lib/store'
import PageHeader from './PageHeader'
import SendWay, { OpenWhatsApp } from './SendWay'

const blank = { from: '', to: '', purpose: '', start: '', end: '', travellers: 2, message: '', phone: '', name: '', email: '' }
const ORDER = ['from', 'to', 'purpose', 'start', 'end', 'travellers', 'name', 'email', 'phone', 'message']
const today = () => {
  const d = new Date()
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
const inputCls = (err) =>
  `mt-2 min-h-12 w-full border-b-2 bg-transparent py-2 text-lg text-ink outline-none transition-colors focus:border-ocean ${err ? 'border-[#9b2c1c]' : 'border-ink/25'}`

export function Field({ id, label, optional, error, multiline, ...props }) {
  const Tag = multiline ? 'textarea' : 'input'
  return (
    <div className={multiline ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="block font-medium text-ink">
        {label} {optional && <span className="font-normal text-muted">(optional)</span>}
      </label>
      <Tag id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className={inputCls(error)} {...props} />
      {error && <p id={`${id}-err`} className="mt-2 text-sm font-medium text-[#9b2c1c]">{error}</p>}
    </div>
  )
}

/** `preset` fills in answers the visitor has already given, such as in the visa checker. */
export function EnquiryForm({ service, preset }) {
  const { user } = useAuth()
  const { site } = useContent()
  const { enquiry: w, buttons, planner, menu } = site.words
  const [f, setF] = useState(blank)
  const [channel, setChannel] = useState('')
  const [website, setWebsite] = useState('')
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | sending | sent
  const [failure, setFailure] = useState('')
  const [sent, setSent] = useState({})
  const done = useRef(null)
  const form = useRef(null)
  const { asks, required } = enquiryFields[service]
  const labels = site.forms[service] || {}
  const fields = { ...Object.fromEntries(asks.map((k) => [k, labels[k]])), required }

  useEffect(() => {
    if (user) setF((x) => ({ ...x, name: x.name || user.name, email: x.email || user.email }))
  }, [user])
  useEffect(() => {
    setErrors({})
    setFailure('')
    setStatus('idle')
  }, [service])
  useEffect(() => {
    if (preset) setF((x) => ({ ...x, ...preset }))
  }, [preset])
  useEffect(() => {
    if (status === 'sent') done.current?.focus()
  }, [status])

  const showErrors = (e) => {
    setErrors(e)
    const first = ORDER.find((k) => e[k])
    if (first) form.current?.querySelector(`#enq-${first}`)?.focus()
  }

  const check = () => {
    const e = {}
    for (const k of fields.required) if (!String(f[k]).trim()) e[k] = k === 'message' ? 'Write a short message.' : `${fields[k]} is required.`
    if (fields.start && fields.end && f.start && f.end && f.end < f.start) e.end = 'This is before the first date.'
    if (fields.travellers && !(Number.isInteger(Number(f.travellers)) && f.travellers >= 1 && f.travellers <= 50)) e.travellers = 'Enter a number from 1 to 50.'
    if (!f.name.trim()) e.name = 'Please tell us your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email, like you@example.com.'
    return e
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (status === 'sending') return
    const e = check()
    showErrors(e)
    if (Object.keys(e).length) return
    setStatus('sending')
    setFailure('')
    try {
      const r = await api('/enquiry', { method: 'POST', body: { ...f, travellers: Number(f.travellers), service, channel, website } })
      setSent(r)
      setStatus('sent')
      setF((x) => ({ ...blank, ...preset, name: x.name, email: x.email, phone: x.phone }))
    } catch (err) {
      setStatus('idle')
      setFailure(err.message)
      if (err.errors) showErrors(err.errors)
    }
  }

  if (status === 'sent')
    return (
      <div ref={done} tabIndex={-1} role="status" className="outline-none">
        <h2 className="display text-4xl text-ink md:text-5xl">{w.thanks}</h2>
        <p className="mt-5 max-w-lg text-muted">
          {sent.whatsapp ? site.words.whatsapp.last : w.soon} {sent.emailed && planner.confirmation}
        </p>
        {sent.whatsapp && <OpenWhatsApp href={sent.whatsapp} />}
        {sent.ref && <p className="mt-4 font-semibold text-ink">{planner.reference.replaceAll('{ref}', sent.ref)}</p>}
        <button type="button" onClick={() => setStatus('idle')} className="mt-8 min-h-12 border border-ink/25 px-6 font-medium text-ink transition-colors hover:border-ocean">{buttons.sendAnother}</button>
      </div>
    )

  const bind = (k) => ({
    id: `enq-${k}`,
    value: f[k],
    error: errors[k],
    onChange: (e) => {
      const v = e.target.value
      setF((x) => ({ ...x, [k]: v }))
      if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
    },
  })
  const opt = (k) => !fields.required.includes(k)

  return (
    <form ref={form} onSubmit={submit} noValidate className="relative">
      <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
        {fields.from && <Field label={fields.from} optional={opt('from')} maxLength={100} {...bind('from')} />}
        {fields.to && <Field label={fields.to} optional={opt('to')} maxLength={100} {...bind('to')} />}
        {fields.purpose && (
          <div>
            <label htmlFor="enq-purpose" className="block font-medium text-ink">{fields.purpose} <span className="font-normal text-muted">(optional)</span></label>
            <select id="enq-purpose" value={f.purpose} onChange={bind('purpose').onChange} className={inputCls()}>
              <option value=""></option>
              {site.lists.purposes.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </div>
        )}
        {fields.start && <Field label={fields.start} optional={opt('start')} type="date" min={today()} {...bind('start')} />}
        {fields.end && <Field label={fields.end} optional={opt('end')} type="date" min={f.start || today()} {...bind('end')} />}
        {fields.travellers && <Field label={fields.travellers} type="number" min={1} max={50} {...bind('travellers')} />}
        <Field label={planner.name} autoComplete="name" maxLength={80} {...bind('name')} />
        <Field label={planner.email} type="email" autoComplete="email" maxLength={160} {...bind('email')} />
        <Field label={w.phone} optional type="tel" autoComplete="tel" maxLength={40} {...bind('phone')} />
        <Field label={service === 'general' ? w.message : planner.notes} optional={opt('message')} multiline rows={3} maxLength={2000} {...bind('message')} />
        <div className="sm:col-span-2"><SendWay name="enq-channel" value={channel} onChange={setChannel} /></div>
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="enq-website">Website</label>
        <input id="enq-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      {failure && <p role="alert" className="mt-6 rounded-sm border border-[#9b2c1c]/30 bg-[#9b2c1c]/5 px-4 py-3 text-sm font-medium text-[#9b2c1c]">{failure}</p>}
      <div className="mt-9 flex flex-wrap items-center gap-5">
        <button type="submit" disabled={status === 'sending'} className="flex min-h-12 items-center gap-3 bg-ocean px-7 font-medium text-sand transition-colors duration-200 hover:bg-teal disabled:cursor-wait disabled:opacity-70">
          {status === 'sending' && <span className="h-4 w-4 animate-spin rounded-full border-2 border-sand/30 border-t-sand" aria-hidden="true" />}
          {status === 'sending' ? 'Sending…' : buttons.sendEnquiry}
        </button>
        <p className="text-sm text-muted">{w.privacy} <a href="/privacy" className="font-semibold text-teal underline underline-offset-4 hover:text-ocean">{menu.privacy}</a></p>
      </div>
    </form>
  )
}

export default function Services({ params }) {
  const { pages, words } = useContent().site
  const page = pages.services
  const current = page.items.find((s) => s.id === params.get('type')) || page.items[0]
  return (
    <main id="main" tabIndex={-1} className="bg-sand outline-none">
      <PageHeader eyebrow={words.menu.services} title={page.title} intro={page.intro} />
      <section className="px-5 py-14 md:px-10 md:py-24">
        <div className="mx-auto grid max-w-[1600px] gap-12 lg:grid-cols-12">
          <fieldset className="lg:col-span-5">
            <legend className="font-semibold text-ink">{words.enquiry.need}</legend>
            <div className="mt-4 border-t border-ink/15">
              {page.items.map((s) => {
                const on = s.id === current.id
                return (
                  <label key={s.id} className="flex cursor-pointer gap-4 border-b border-ink/15 py-5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus">
                    <input type="radio" name="service" value={s.id} checked={on} onChange={() => navigate(`/services?type=${s.id}`, { replace: true })} className="mt-2 h-4 w-4 shrink-0 accent-[#0b3a3a]" />
                    <span>
                      <span className={`display block text-3xl transition-colors ${on ? 'italic text-teal' : 'text-ink'}`}>{s.label}</span>
                      <span className="mt-2 block text-muted">{s.text}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
          <div className="self-start rounded-sm bg-shell p-6 md:p-10 lg:col-span-7">
            <p className="eyebrow mb-8 text-teal">{current.label}</p>
            <EnquiryForm service={current.id} />
          </div>
        </div>
      </section>
    </main>
  )
}
