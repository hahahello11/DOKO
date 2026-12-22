// Newsletter sign-ups: see them, remove one, or download the list for a mailing service.
import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { ConfirmDelete } from './ui'

export default function Newsletter({ toast }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => {
    api('/admin/subscribers').then((r) => setItems(r.items)).catch((e) => setError(e.message))
  }, [])
  useEffect(load, [load])

  const remove = async (x) => {
    try {
      await api(`/admin/subscribers/${x.id}`, { method: 'DELETE' })
      toast(`${x.email} removed`)
      load()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-5xl text-ink">Newsletter</h1>
          <p className="mt-2 max-w-xl text-muted">People who signed up in the footer. The site does not send the newsletter itself: download the list and add it to your mailing service.</p>
        </div>
        {items?.length > 0 && (
          <a href="/api/admin/subscribers.csv" download className="inline-flex min-h-10 items-center rounded-full bg-ocean px-4 text-sm font-semibold text-sand transition-colors hover:bg-teal">Download list (CSV)</a>
        )}
      </div>
      {error && <p role="alert" className="mt-6 text-[#9b2c1c]">{error}</p>}
      {!items && !error && <p className="mt-10 text-muted">Loading…</p>}
      {items?.length === 0 && <p className="mt-10 text-muted">No sign-ups yet.</p>}
      {items?.length > 0 && (
        <ul className="mt-8 divide-y divide-ink/10 rounded-lg border border-ink/10 bg-shell">
          {items.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="break-all font-semibold text-ink">{x.email}</p>
                <p className="text-sm text-muted">{new Date(x.createdAt.replace(' ', 'T') + 'Z').toLocaleDateString('en-GB', { dateStyle: 'medium' })}</p>
              </div>
              <ConfirmDelete what={x.email} onConfirm={() => remove(x)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
