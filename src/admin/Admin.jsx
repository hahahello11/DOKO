// DOKO admin: edit journeys, experiences and testimonials; follow trip requests.
import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { useAuth, useContent } from '../lib/store'
import { img } from '../lib/media'
import JourneyEditor from './JourneyEditor'
import SiteContent from './SiteContent'
import Enquiries from './Enquiries'
import Newsletter from './Newsletter'
import { navigate, useAddress } from '../lib/nav'
import { fullDate, lengthOf, money, priceOf, showDate } from '../lib/estimate'
import { mayLeave, useUnsaved } from './unsaved'
import { Button, ConfirmDelete, IconButton, Icon, ImageInput, Text, useToast } from './ui'

const ADMIN_WORDS = { day: 'day', days: 'days', from: 'from', askPrice: 'no price yet' }
const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'upcoming', label: 'Upcoming tours' },
  { id: 'journeys', label: 'Journeys' },
  { id: 'experiences', label: 'Experiences' },
  { id: 'approvals', label: 'To approve' },
  { id: 'testimonials', label: 'Testimonials' },
  { id: 'requests', label: 'Trip requests' },
  { id: 'enquiries', label: 'Enquiries' },
  { id: 'newsletter', label: 'Newsletter' },
  { id: 'site', label: 'Site content' },
]

/** The numbers on the Overview and beside the menu. Checked again every minute, and after every change. */
const COUNT_EVERY = 60_000
function useOverview(on, tab) {
  const [o, setO] = useState(null)
  const load = useCallback(() => api('/admin/overview').then(setO).catch(() => {}), [])
  useEffect(() => {
    if (!on) return
    load()
    const id = setInterval(() => document.visibilityState === 'visible' && load(), COUNT_EVERY)
    window.addEventListener('focus', load)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', load)
    }
  }, [on, tab, load])
  return [o, load]
}
const NEW_IN = { requests: 'newRequests', enquiries: 'newEnquiries', approvals: 'waitingStories' }

function AdminLogin({ onDone }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api('/auth/admin/login', { method: 'POST', body: { email, password } })
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <main id="main" className="grain flex min-h-screen items-center justify-center bg-deep px-5">
      <form onSubmit={submit} className="w-full max-w-sm rounded-lg bg-sand p-8 shadow-2xl">
        <p className="eyebrow text-teal">DOKO · Admin</p>
        <h1 className="display mt-3 text-4xl text-ink">Sign in to edit the site</h1>
        <div className="mt-8 space-y-5">
          <Text label="Admin email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Text label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <p role="alert" className="text-sm font-medium text-[#9b2c1c]">{error}</p>}
          <Button type="submit" busy={busy} className="w-full min-h-12">Sign in</Button>
        </div>
        <a href="/" className="mt-6 block text-center text-sm font-semibold text-teal hover:text-ocean">← Back to the website</a>
      </form>
    </main>
  )
}

function Overview({ go, o }) {
  const stats = o
    ? [
        { n: o.published, of: o.journeys, label: 'Journeys live', tab: 'journeys' },
        { n: o.newRequests, label: 'New trip requests', tab: 'requests', hot: o.newRequests > 0 },
        { n: o.newEnquiries, label: 'New enquiries', tab: 'enquiries', hot: o.newEnquiries > 0 },
        { n: o.waitingStories, label: 'Messages to approve', tab: 'approvals', hot: o.waitingStories > 0 },
        { n: o.requests, label: 'Requests in total', tab: 'requests' },
        { n: o.subscribers, label: 'Newsletter sign-ups', tab: 'newsletter' },
        { n: o.users, label: 'Visitor accounts' },
      ]
    : []
  return (
    <div>
      <h1 className="display text-5xl text-ink">Good to see you.</h1>
      <p className="mt-3 max-w-xl text-muted">Changes you save here appear on the website straight away. Hidden items stay in the admin until you publish them.</p>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((s) => (
          <button
            key={s.label}
            type="button"
            disabled={!s.tab}
            onClick={() => s.tab && go(s.tab)}
            className={`rounded-lg border p-6 text-left transition-colors ${s.hot ? 'border-sun bg-sun/15' : 'border-ink/10 bg-shell'} ${s.tab ? 'hover:border-ocean' : 'cursor-default'}`}
          >
            <span className="display block text-6xl text-ink">
              {s.n}
              {s.of != null && <span className="text-3xl text-muted"> / {s.of}</span>}
            </span>
            <span className="mt-2 block text-sm font-semibold text-muted">{s.label}</span>
          </button>
        ))}
      </div>
      <div className="mt-12 grid gap-4 md:grid-cols-2">
        <button type="button" onClick={() => go('journeys', 'new')} className="flex items-center justify-between rounded-lg bg-ocean p-6 text-left text-sand transition-colors hover:bg-teal">
          <span>
            <span className="display block text-3xl">Add a journey</span>
            <span className="text-sm text-sand/75">New destination, itinerary and photos</span>
          </span>
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sand/15">{Icon.plus}</span>
        </button>
        <button type="button" onClick={() => go('requests')} className="flex items-center justify-between rounded-lg border border-ink/15 bg-shell p-6 text-left transition-colors hover:border-ocean">
          <span>
            <span className="display block text-3xl text-ink">Answer requests</span>
            <span className="text-sm text-muted">Update the status visitors see in My trips</span>
          </span>
          <span className="text-2xl text-teal">→</span>
        </button>
      </div>
      {o && (
        <p className="mt-8 text-sm text-muted">
          {o.lastBackup ? `Last database backup: ${new Date(o.lastBackup).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}. One is made every day and the last 14 are kept.` : 'No database backup yet.'}
        </p>
      )}
    </div>
  )
}

/** Generic list with reorder / publish / delete. */
function useList(kind, wanted) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => {
    api(`/admin/${kind}`)
      .then((r) => setItems(wanted ? r.items.filter(wanted) : r.items))
      .catch((e) => setError(e.message))
  }, [kind, wanted])
  useEffect(() => {
    load()
  }, [load])
  const move = async (i, dir) => {
    const next = [...items]
    const [x] = next.splice(i, 1)
    next.splice(i + dir, 0, x)
    setItems(next)
    await api(`/admin/${kind}/reorder`, { method: 'POST', body: { ids: next.map((n) => n.id) } }).catch((e) => {
      setError(e.message)
      load()
    })
  }
  return { items, error, setError, load, move }
}

function RowControls({ i, count, move, published, onPublish, onApprove, extra, onEdit, onDelete, what }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {!onApprove && (
        <>
          {count > 8 && (
            <select aria-label="Position in the list" value={i} onChange={(e) => move(i, Number(e.target.value) - i)} className="min-h-10 rounded-full border border-ink/15 bg-transparent px-2 text-sm tabular-nums">
              {Array.from({ length: count }, (_, k) => <option key={k} value={k}>{k + 1}</option>)}
            </select>
          )}
          <IconButton label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>{Icon.up}</IconButton>
          <IconButton label="Move down" disabled={i === count - 1} onClick={() => move(i, 1)}>{Icon.down}</IconButton>
        </>
      )}
      {extra}
      {onApprove ? (
        <Button onClick={onApprove}>Approve</Button>
      ) : (
        <label className="ml-1 flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm hover:bg-ink/5">
          <input type="checkbox" checked={published} onChange={(e) => onPublish(e.target.checked)} className="h-4 w-4 accent-[#0b3a3a]" />
          Live
        </label>
      )}
      <Button variant="ghost" onClick={onEdit}>Edit</Button>
      <ConfirmDelete what={what} onConfirm={onDelete} />
    </div>
  )
}

function Journeys({ toast, startNew, clearStartNew }) {
  const { items, error, setError, load, move } = useList('journeys')
  const [editing, setEditing] = useState(startNew ? 'new' : null)

  useEffect(() => {
    if (startNew) clearStartNew()
  }, [startNew, clearStartNew])

  const patch = async (j, body, ok) => {
    try {
      await api(`/admin/journeys/${j.id}`, { method: 'PATCH', body })
      toast(ok)
      load()
    } catch (e) {
      toast(Object.values(e.errors || {})[0] || e.message, 'error')
    }
  }

  if (editing) {
    return (
      <JourneyEditor
        item={editing === 'new' ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={(msg) => {
          toast(msg)
          setEditing(null)
          load()
        }}
      />
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-5xl text-ink">Journeys</h1>
          <p className="mt-2 text-muted">This is the order visitors see: in the places slider, the tour list, the itinerary menu and the site menu. Use the arrows, or pick a number to jump further. Add a journey to add a new place, and it joins at the end. Only the gold line on the globe keeps its own order, west to east. The detailed itinerary opens on the first one. The starred journey is where the globe starts.</p>
        </div>
        <Button onClick={() => setEditing('new')}>{Icon.plus} New journey</Button>
      </div>
      {error && <p role="alert" className="mt-6 text-[#9b2c1c]">{error}</p>}
      {!items && !error && <p className="mt-10 text-muted">Loading…</p>}
      <ul className="mt-8 divide-y divide-ink/10 rounded-lg border border-ink/10 bg-shell">
        {items?.map((j, i) => (
          <li key={j.id} className={`flex flex-col gap-4 p-4 lg:flex-row lg:items-center ${j.published ? '' : 'opacity-60'}`}>
            <img src={img(j.image, 240, 160)} alt="" className="h-16 w-24 shrink-0 rounded object-cover" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-semibold text-ink">
                {j.title}
                {j.featured && <span className="rounded-full bg-sun/25 px-2 py-0.5 text-xs font-bold text-deep">Featured</span>}
                {!j.published && <span className="rounded-full bg-ink/10 px-2 py-0.5 text-xs font-bold text-muted">Hidden</span>}
                {j.published && j.onHome === false && !j.featured && <span className="rounded-full bg-ink/10 px-2 py-0.5 text-xs font-bold text-muted">Not on the slider</span>}
              </p>
              <p className="truncate text-sm text-muted">
                {[`${j.place}, ${j.region}`, lengthOf(j, ADMIN_WORDS), priceOf(j, ADMIN_WORDS)].filter(Boolean).join(' · ')}
              </p>
            </div>
            <RowControls
              i={i}
              count={items.length}
              move={move}
              published={j.published}
              onPublish={(v) => patch(j, { published: v }, v ? `${j.title} is live` : `${j.title} is hidden`)}
              extra={
                <IconButton label={j.featured ? 'Featured journey' : 'Make featured'} disabled={j.featured} onClick={() => patch(j, { featured: true }, `${j.title} is now featured`)}>
                  <span className={j.featured ? 'text-sun' : ''}>{Icon.star(j.featured)}</span>
                </IconButton>
              }
              onEdit={() => setEditing(j)}
              what={`“${j.title}”`}
              onDelete={async () => {
                try {
                  await api(`/admin/journeys/${j.id}`, { method: 'DELETE' })
                  toast(`${j.title} deleted`)
                  load()
                } catch (e) {
                  setError(Object.values(e.errors || {})[0] || e.message)
                }
              }}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Inline editor for experiences and testimonials. */
function SimpleList({ kind, wanted, title, intro, empty = 'Nothing here yet.', fields, blank, summary, toast }) {
  const { items, error, setError, load, move } = useList(kind, wanted)
  const [editing, setEditing] = useState(null) // { id?, ...data }
  const [start, setStart] = useState('')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  useUnsaved(!!editing && JSON.stringify(editing) !== start)
  const edit = (x) => {
    if (!mayLeave()) return
    setErrors({})
    setStart(JSON.stringify(x))
    setEditing(x)
  }

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      if (editing.id) await api(`/admin/${kind}/${editing.id}`, { method: 'PUT', body: editing })
      else await api(`/admin/${kind}`, { method: 'POST', body: editing })
      toast('Saved')
      setEditing(null)
      load()
    } catch (err) {
      setErrors(err.errors || {})
    } finally {
      setBusy(false)
    }
  }

  const form = editing && (
    <form onSubmit={save} className="space-y-5 rounded-lg border border-ocean/30 bg-shell p-6">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal">{editing.id ? 'Edit' : 'New'}</p>
      {fields.map((f) =>
        f.image ? (
          <ImageInput key={f.k} label={f.label} value={editing[f.k] || ''} onChange={(v) => setEditing((x) => ({ ...x, [f.k]: v }))} error={errors[f.k]} />
        ) : (
          <Text
            key={f.k}
            label={f.label}
            hint={f.hint}
            multiline={f.multiline}
            type={f.type}
            value={editing[f.k] || ''}
            onChange={(e) => setEditing((x) => ({ ...x, [f.k]: e.target.value }))}
            error={errors[f.k]}
          />
        ),
      )}
      <div className="flex justify-end gap-2">
        <Button variant="quiet" onClick={() => edit(null)}>Cancel</Button>
        <Button type="submit" busy={busy}>Save</Button>
      </div>
    </form>
  )

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-5xl text-ink">{title}</h1>
          <p className="mt-2 text-muted">{intro}</p>
        </div>
        {blank && <Button onClick={() => edit({ ...blank })} disabled={!!editing && !editing.id}>{Icon.plus} Add</Button>}
      </div>
      {error && <p role="alert" className="mt-6 text-[#9b2c1c]">{error}</p>}
      {editing && !editing.id && <div className="mt-8">{form}</div>}
      {!items && !error && <p className="mt-10 text-muted">Loading…</p>}
      {items?.length === 0 && <p className="mt-10 text-muted">{empty}</p>}
      <ul className="mt-8 space-y-3">
        {items?.map((x, i) =>
          editing?.id === x.id ? (
            <li key={x.id}>{form}</li>
          ) : (
            <li key={x.id} className={`flex flex-col gap-4 rounded-lg border border-ink/10 bg-shell p-4 lg:flex-row lg:items-center ${x.waiting ? 'border-sun bg-sun/10' : x.published ? '' : 'opacity-60'}`}>
              {summary(x)}
              <RowControls
                i={i}
                count={items.length}
                move={move}
                onApprove={
                  x.waiting &&
                  (async () => {
                    try {
                      await api(`/admin/${kind}/${x.id}/approve`, { method: 'POST', body: {} })
                      toast('Approved. It is on the website now.')
                    } catch (e) {
                      setError(e.message)
                    }
                    load()
                  })
                }
                published={x.published}
                onPublish={async (v) => {
                  await api(`/admin/${kind}/${x.id}`, { method: 'PATCH', body: { published: v } }).catch((e) => setError(e.message))
                  load()
                }}
                onEdit={() => edit({ ...x })}
                what="this"
                onDelete={async () => {
                  await api(`/admin/${kind}/${x.id}`, { method: 'DELETE' }).catch((e) => setError(e.message))
                  toast('Deleted')
                  load()
                }}
              />
            </li>
          ),
        )}
      </ul>
    </div>
  )
}

const STATUS_STYLE = {
  received: 'bg-sun/25 text-deep',
  'itinerary sent': 'bg-sea/30 text-ocean',
  booked: 'bg-ocean text-sand',
  closed: 'bg-ink/10 text-muted',
}

function Requests({ toast }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(null)
  const name = useContent()?.site.brand.short

  const load = useCallback(() => {
    api('/admin/requests').then(setData).catch((e) => setError(e.message))
  }, [])
  useEffect(() => {
    load()
  }, [load])

  const setStatus = async (r, status) => {
    setData((d) => ({ ...d, items: d.items.map((x) => (x.id === r.id ? { ...x, status } : x)) }))
    try {
      await api(`/admin/requests/${r.id}`, { method: 'PATCH', body: { status } })
      toast(`${r.ref}: ${status}`)
    } catch (e) {
      toast(e.message, 'error')
      load()
    }
  }

  const items = data?.items.filter((r) => filter === 'all' || r.status === filter) || []
  const total = (r) => money({ usd: r.total, ils: r.totalIls })

  return (
    <div>
      <h1 className="display text-5xl text-ink">Trip requests</h1>
      <p className="mt-2 text-muted">Every planner request lands here. Visitors with an account see the status in My trips.</p>
      {data && (
        <div role="group" aria-label="Filter by status" className="mt-8 flex flex-wrap gap-2">
          {['all', ...data.statuses].map((s) => {
            const n = s === 'all' ? data.items.length : data.items.filter((r) => r.status === s).length
            return (
              <button
                key={s}
                type="button"
                aria-pressed={filter === s}
                onClick={() => setFilter(s)}
                className={`min-h-10 rounded-full border px-4 text-sm capitalize transition-colors ${filter === s ? 'border-ocean bg-ocean text-sand' : 'border-ink/20 bg-shell hover:border-ocean'}`}
              >
                {s} <span className="opacity-70">{n}</span>
              </button>
            )
          })}
        </div>
      )}
      {error && <p role="alert" className="mt-6 text-[#9b2c1c]">{error}</p>}
      {!data && !error && <p className="mt-10 text-muted">Loading…</p>}
      {data && items.length === 0 && <p className="mt-10 text-muted">No requests here yet.</p>}
      <ul className="mt-6 divide-y divide-ink/10 rounded-lg border border-ink/10 bg-shell">
        {items.map((r) => (
          <li key={r.id} className="p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <button type="button" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)} className="min-w-0 flex-1 text-left">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {r.ref} · {new Date(r.createdAt.replace(' ', 'T') + 'Z').toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
                <p className="mt-1 font-semibold text-ink">
                  {r.name} <span className="font-normal text-muted">→ {r.title}</span>
                </p>
                <p className="text-sm text-muted">
                  {r.departure ? `Departs ${showDate(r.departure)}` : r.month} · {r.days} days · {r.travellers} travellers · {total(r) ? `est. ${total(r)}` : 'price to be confirmed'}
                  {r.channel === 'whatsapp' && <span className="ml-2 rounded-full bg-teal/15 px-2 py-0.5 text-xs font-semibold text-teal">WhatsApp</span>}
                  {r.hasAccount && <span className="ml-2 rounded-full bg-teal/15 px-2 py-0.5 text-xs font-semibold text-teal">Has account</span>}
                </p>
              </button>
              <label className="flex items-center gap-2 text-sm">
                <span className="sr-only">Status for {r.ref}</span>
                <select
                  value={r.status}
                  onChange={(e) => setStatus(r, e.target.value)}
                  className={`min-h-10 rounded-full border-0 px-4 text-sm font-semibold capitalize ${STATUS_STYLE[r.status]}`}
                >
                  {data.statuses.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            {open === r.id && (
              <dl className="mt-4 grid gap-x-8 gap-y-3 rounded-md bg-sand/70 p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ['Email', <a key="e" className="font-semibold text-teal underline" href={`mailto:${r.email}?subject=${encodeURIComponent(`Your ${name} trip ${r.ref}`)}`}>{r.email}</a>],
                  ...(r.departure ? [['Departure', showDate(r.departure)]] : []),
                  ['Landscapes', (r.landscapes || []).join(', ') || '—'],
                  ['Pace', <span key="p" className="capitalize">{r.pace}</span>],
                  ['Comfort', <span key="c" className="capitalize">{r.comfort}</span>],
                  ...(total(r) ? [['Per person', money({ usd: r.perPerson, ils: r.perPersonIls })], ['Total', total(r)]] : [['Price', 'To be confirmed']]),
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{k}</dt>
                    <dd className="mt-0.5 text-ink">{v}</dd>
                  </div>
                ))}
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Notes</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap text-ink">{r.notes || '—'}</dd>
                </div>
              </dl>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

const UPCOMING_FIELDS = [
  { k: 'title', label: 'Title', hint: '(e.g. “Mount Hermon”)' },
  { k: 'place', label: 'Place', hint: '(e.g. “Golan Heights, Israel”)' },
  { k: 'date', label: 'Date of the tour', type: 'date' },
  { k: 'until', label: 'Last day', hint: '(only for tours longer than one day)', type: 'date' },
  { k: 'priceUsd', label: 'Price per person in US dollars ($)', hint: '(fill in one or both)', type: 'number' },
  { k: 'priceIls', label: 'Price per person in shekels (₪)', hint: '(an empty one is worked out from your exchange rate in Site content)', type: 'number' },
  { k: 'price', label: 'Price in your own words', hint: '(used when both prices are empty)' },
  { k: 'seats', label: 'Places', hint: '(e.g. “12 places left”)' },
  { k: 'meeting', label: 'Meeting point and time' },
  { k: 'text', label: 'Short description', multiline: true },
  { k: 'includes', label: 'What’s included', hint: '(one per line)', multiline: true },
  { k: 'bring', label: 'What to bring', hint: '(one per line)', multiline: true },
  { k: 'image', label: 'Photo', image: true },
  { k: 'alt', label: 'Describe the photo', hint: '(for screen readers)' },
]
const isWaiting = (x) => x.waiting
const isApproved = (x) => !x.waiting
const STORY_FIELDS = [
  { k: 'quote', label: 'Message', multiline: true },
  { k: 'name', label: 'Name', hint: '(e.g. "Amara & Jon Okafor")' },
  { k: 'trip', label: 'Trip', hint: '(e.g. "Khumbu, April")' },
]
const storySummary = (x) => (
  <div className="min-w-0 flex-1">
    <p className={`${x.waiting ? '' : 'line-clamp-2'} text-ink`}>&ldquo;{x.quote}&rdquo;</p>
    <p className="mt-1 text-sm text-muted">{x.name} · {x.trip}{x.email && <> · <a href={`mailto:${x.email}`} className="font-semibold text-teal underline">{x.email}</a></>}</p>
  </div>
)

export default function Admin() {
  const { admin, checked, refresh } = useAuth()
  const content = useContent()
  // The open tab is part of the address (/admin?tab=requests), so reloading keeps it.
  const wanted = new URLSearchParams(useAddress().split('?')[1]).get('tab')
  const tab = TABS.some((t) => t.id === wanted) ? wanted : 'overview'
  const tabs = useRef(null)
  useEffect(() => {
    // On a phone the tab bar scrolls sideways: keep the open one in view.
    const bar = tabs.current
    const on = bar?.querySelector('[aria-current]')
    if (on) bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2 })
  }, [tab, admin, checked])
  const [startNew, setStartNew] = useState(false)
  const [toast, toastNode] = useToast()
  const clearStartNew = useCallback(() => setStartNew(false), [])

  // Keep the public site in step with edits.
  const [overview, recount] = useOverview(!!admin, tab)
  const notify = (msg, tone) => {
    toast(msg, tone)
    recount()
    if (tone !== 'error') content?.reload()
  }

  if (!checked) return <main className="min-h-screen bg-deep" />
  if (!admin) return <AdminLogin onDone={refresh} />

  const go = (t, extra) => {
    navigate(t === 'overview' ? '/admin' : `/admin?tab=${t}`)
    setStartNew(extra === 'new')
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="min-h-screen bg-sand lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="grain bg-deep text-sand lg:sticky lg:top-0 lg:h-screen">
        <div className="flex items-center justify-between p-5 lg:block lg:p-7">
          <a href="/" className="display text-3xl">DOKO</a>
          <p className="eyebrow mt-1 hidden text-sea lg:block">Admin</p>
        </div>
        <nav ref={tabs} aria-label="Admin" className="relative no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-4">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => go(t.id)}
              className={`min-h-11 shrink-0 rounded-md px-4 text-left text-sm font-semibold transition-colors ${tab === t.id ? 'bg-sand text-deep' : 'text-sand/80 hover:bg-sand/10 hover:text-sand'}`}
            >
              {t.label}
              {overview?.[NEW_IN[t.id]] > 0 && (
                <span className="ml-2 inline-flex min-w-6 justify-center rounded-full bg-brass px-1.5 text-xs font-bold leading-5 tabular-nums text-deep">{overview[NEW_IN[t.id]]}<span className="sr-only"> new</span></span>
              )}
            </button>
          ))}
        </nav>
        <div className="flex gap-1 px-3 pb-3 lg:absolute lg:bottom-6 lg:block lg:w-full lg:space-y-1 lg:px-4">
          <a href="/" className="flex min-h-11 items-center rounded-md px-4 text-sm text-sand/80 hover:bg-sand/10 hover:text-sand">View website ↗</a>
          <button
            type="button"
            onClick={async () => {
              await api('/admin/logout', { method: 'POST', body: {} }).catch(() => {})
              refresh()
            }}
            className="flex min-h-11 w-full items-center rounded-md px-4 text-sm text-sand/80 hover:bg-sand/10 hover:text-sand"
          >
            Sign out
          </button>
        </div>
      </aside>
      <main id="main" className="px-5 py-10 md:px-10 lg:py-14">
        {overview?.waitingStories > 0 && tab !== 'approvals' && (
          <div role="status" className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-sun bg-sun/15 px-5 py-4">
            <p className="font-semibold text-ink">{overview.waitingStories === 1 ? '1 message from a visitor is' : `${overview.waitingStories} messages from visitors are`} waiting for your approval.</p>
            <Button onClick={() => go('approvals')}>Review</Button>
          </div>
        )}
        {tab === 'overview' && <Overview go={go} o={overview} />}
        {tab === 'journeys' && <Journeys toast={notify} startNew={startNew} clearStartNew={clearStartNew} />}
        {tab === 'upcoming' && (
          <SimpleList
            kind="upcoming"
            title="Upcoming tours"
            intro="Tours with a set date. The first one here is shown large on the home page, the others below it. A tour leaves the website by itself the day after it starts. Details you leave empty are not shown; without any price it reads “Ask us for the price”."
            empty="No upcoming tours. The section is hidden from the website until you add one."
            blank={{ title: '', place: '', date: '', until: '', priceUsd: '', priceIls: '', price: '', seats: '', meeting: '', text: '', includes: '', bring: '', image: '', alt: '' }}
            fields={UPCOMING_FIELDS}
            summary={(x) => (
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <img src={img(x.image, 240, 160)} alt="" className="h-16 w-24 shrink-0 rounded object-cover" />
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{x.title}</p>
                  <p className="text-sm text-muted">{fullDate(x.date, x.until)}{[money({ usd: x.priceUsd, ils: x.priceIls }) || x.price].filter(Boolean).map((p) => ` · ${p}`)}</p>
                  {x.date < new Date().toISOString().slice(0, 10) && <p className="text-sm font-semibold text-sun-deep">This date has passed, so visitors no longer see it.</p>}
                </div>
              </div>
            )}
            toast={notify}
          />
        )}
        {tab === 'experiences' && (
          <SimpleList
            kind="experiences"
            title="Experiences"
            intro={content?.chapters.experiences ? 'The photo stories on the home page, in this order.' : 'This chapter is hidden from the website at the moment. To show it again: Site content, Section headings, Travel experiences.'}
            blank={{ title: '', text: '', image: '', alt: '' }}
            fields={[
              { k: 'title', label: 'Title' },
              { k: 'text', label: 'Text', multiline: true },
              { k: 'image', label: 'Photo', image: true },
              { k: 'alt', label: 'Describe the photo', hint: '(for screen readers)' },
            ]}
            summary={(x) => (
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <img src={img(x.image, 240, 160)} alt="" className="h-16 w-24 shrink-0 rounded object-cover" />
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{x.title}</p>
                  <p className="line-clamp-1 text-sm text-muted">{x.text}</p>
                </div>
              </div>
            )}
            toast={notify}
          />
        )}
        {tab === 'approvals' && (
          <SimpleList
            key="approvals"
            kind="testimonials"
            wanted={isWaiting}
            title="To approve"
            intro="Messages that visitors sent with “Share your story”. Nobody sees one until you approve it. Correct a typing mistake with Edit, or press Delete if you don’t want it."
            empty="Nothing is waiting. New messages appear here, and you get an email for each one."
            fields={STORY_FIELDS}
            summary={storySummary}
            toast={notify}
          />
        )}
        {tab === 'testimonials' && (
          <SimpleList
            key="testimonials"
            kind="testimonials"
            wanted={isApproved}
            title="Testimonials"
            intro="The messages on the home page, shown one at a time. Press Add to write one yourself. Untick Live to hide one for now, or press Delete to remove it for good."
            blank={{ quote: '', name: '', trip: '' }}
            fields={STORY_FIELDS}
            summary={storySummary}
            toast={notify}
          />
        )}
        {tab === 'requests' && <Requests toast={notify} />}
        {tab === 'enquiries' && <Enquiries toast={notify} />}
        {tab === 'newsletter' && <Newsletter toast={toast} />}
        {tab === 'site' && <SiteContent toast={notify} />}
      </main>
      {toastNode}
    </div>
  )
}
