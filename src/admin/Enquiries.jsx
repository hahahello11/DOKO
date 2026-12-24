// Admin inbox for the Services and Contact forms.
import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useContent } from '../lib/store'

const STYLE = { new: 'bg-sun/25 text-deep', replied: 'bg-sea/30 text-ocean', closed: 'bg-ink/10 text-muted' }

export default function Enquiries({ toast }) {
  const [data, setData] = useState(null)
  const name = useContent()?.site.brand.short
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')

  const load = useCallback(() => {
    api('/admin/enquiries').then(setData).catch((e) => setError(e.message))
  }, [])
  useEffect(() => {
    load()
  }, [load])

  const setStatus = async (x, status) => {
    setData((d) => ({ ...d, items: d.items.map((y) => (y.id === x.id ? { ...y, status } : y)) }))
    try {
      await api(`/admin/enquiries/${x.id}`, { method: 'PATCH', body: { status } })
      toast(`${x.ref}: ${status}`)
    } catch (e) {
      toast(e.message, 'error')
      load()
    }
  }

  const items = data?.items.filter((x) => filter === 'all' || x.status === filter) || []
  return (
    <div>
      <h1 className="display text-5xl text-ink">Enquiries</h1>
      <p className="mt-2 text-muted">Messages from the Services and Contact pages. Reply by email, or in your own WhatsApp for those marked WhatsApp, then mark them here.</p>
      {data && (
        <div role="group" aria-label="Filter by status" className="mt-8 flex flex-wrap gap-2">
          {['all', ...data.statuses].map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={filter === s}
              onClick={() => setFilter(s)}
              className={`min-h-10 rounded-full border px-4 text-sm capitalize transition-colors ${filter === s ? 'border-ocean bg-ocean text-sand' : 'border-ink/20 bg-shell hover:border-ocean'}`}
            >
              {s} <span className="opacity-70">{s === 'all' ? data.items.length : data.items.filter((x) => x.status === s).length}</span>
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert" className="mt-6 text-[#9b2c1c]">{error}</p>}
      {!data && !error && <p className="mt-10 text-muted">Loading…</p>}
      {data && items.length === 0 && <p className="mt-10 text-muted">No enquiries here yet.</p>}
      <ul className="mt-6 space-y-3">
        {items.map((x) => (
          <li key={x.id} className="rounded-lg border border-ink/10 bg-shell p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm text-muted">{x.ref} · {new Date(x.createdAt.replace(' ', 'T') + 'Z').toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                <h2 className="mt-1 text-lg font-semibold text-ink">{x.label} <span className="font-normal text-muted">from {x.name}</span>{x.channel === 'whatsapp' && <span className="ml-2 rounded-full bg-teal/15 px-2 py-0.5 text-xs font-semibold text-teal">WhatsApp</span>}</h2>
                <p className="mt-1 flex flex-wrap gap-x-5 text-sm">
                  <a className="font-semibold text-teal underline" href={`mailto:${x.email}?subject=${encodeURIComponent(`Your ${name} enquiry ${x.ref}`)}`}>{x.email}</a>
                  {x.phone && <a className="font-semibold text-teal underline" href={`tel:${x.phone.replace(/[^\d+]/g, '')}`}>{x.phone}</a>}
                </p>
              </div>
              <select aria-label={`Status for ${x.ref}`} value={x.status} onChange={(e) => setStatus(x, e.target.value)} className={`min-h-10 rounded-full border-0 px-4 text-sm font-semibold capitalize ${STYLE[x.status]}`}>
                {data.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {x.answers.length > 0 && (
              <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3 text-sm">
                {x.answers.map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="font-semibold text-ink">{v}</dd></div>)}
              </dl>
            )}
            {x.message && <p className="mt-4 max-w-3xl whitespace-pre-wrap break-words text-ink">{x.message}</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}
