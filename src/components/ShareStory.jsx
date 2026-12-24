// "Share your story": a button that opens a short form. Stories wait for the admin's approval.
import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { lockScroll } from '../lib/scroll'
import { useAuth, useContent } from '../lib/store'
import { Field } from './Enquiry'

const blank = { quote: '', trip: '', name: '', email: '' }
const ORDER = ['quote', 'trip', 'name', 'email']
const MAX = 400

export default function ShareStory({ onOpenChange }) {
  const { words } = useContent().site
  const { stories: w, planner, menu } = words
  const { user } = useAuth()
  const opener = useRef(null)
  const dialog = useRef(null)
  const done = useRef(null)
  const [f, setF] = useState(blank)
  const [website, setWebsite] = useState('')
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | sending | sent
  const [failure, setFailure] = useState('')

  useEffect(() => {
    if (user) setF((x) => ({ ...x, name: x.name || user.name, email: x.email || user.email }))
  }, [user])
  useEffect(() => {
    if (status === 'sent') done.current?.focus()
  }, [status])
  useEffect(() => () => lockScroll(false), [])

  const open = () => {
    if (status === 'sent') setStatus('idle')
    dialog.current.showModal()
    lockScroll(true)
    onOpenChange(true)
  }
  const close = () => dialog.current.close()
  const closed = () => {
    lockScroll(false)
    onOpenChange(false)
    opener.current?.focus({ preventScroll: true }) // Safari doesn't return the keyboard here by itself
  }

  const showErrors = (e) => {
    setErrors(e)
    const first = ORDER.find((k) => e[k])
    if (first) dialog.current.querySelector(`#story-${first}`)?.focus()
  }
  const submit = async (ev) => {
    ev.preventDefault()
    if (status === 'sending') return
    setStatus('sending')
    setFailure('')
    setErrors({})
    try {
      await api('/story', { method: 'POST', body: { ...f, website } })
      setStatus('sent')
      setF((x) => ({ ...blank, name: x.name, email: x.email }))
    } catch (err) {
      setStatus('idle')
      if (err.errors) showErrors(err.errors)
      else setFailure(err.message)
    }
  }
  const bind = (k) => ({
    id: `story-${k}`,
    value: f[k],
    error: errors[k],
    onChange: (e) => {
      const v = e.target.value
      setF((x) => ({ ...x, [k]: v }))
      if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
    },
  })

  return (
    <>
      <button ref={opener} type="button" onClick={open} className="min-h-12 border-b border-brass-deep/60 font-medium text-ink transition-colors duration-300 hover:border-ocean hover:text-teal">
        {w.share}
      </button>
      <dialog
        ref={dialog}
        onClose={closed}
        onClick={(e) => e.target === dialog.current && close()}
        aria-labelledby="story-title"
        data-lenis-prevent
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-2rem))] overflow-y-auto rounded-sm bg-shell p-0 text-ink backdrop:bg-deep/80"
      >
        <div className="relative p-6 md:p-10">
          <button type="button" onClick={close} aria-label={w.close} className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-ink/5">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          {status === 'sent' ? (
            <div ref={done} tabIndex={-1} role="status" className="pr-10 outline-none">
              <h3 id="story-title" className="display text-4xl md:text-5xl">{w.thanks}</h3>
              <p className="mt-4 text-muted">{w.soon}</p>
              <button type="button" onClick={close} className="mt-8 min-h-12 border border-ink/25 px-6 font-medium transition-colors hover:border-ocean">{w.close}</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <h3 id="story-title" className="display pr-10 text-4xl md:text-5xl">{w.title}</h3>
              <p className="mt-3 max-w-md text-muted">{w.intro}</p>
              <div className="mt-7 grid gap-x-8 gap-y-6 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label={w.story} multiline rows={4} maxLength={MAX} {...bind('quote')} />
                  <p className="mt-1 text-right text-sm tabular-nums text-muted" aria-hidden="true">{f.quote.length} / {MAX}</p>
                </div>
                <div className="sm:col-span-2"><Field label={w.trip} placeholder={w.tripHint} maxLength={80} {...bind('trip')} /></div>
                <Field label={planner.name} autoComplete="name" maxLength={80} {...bind('name')} />
                <div>
                  <Field label={planner.email} type="email" autoComplete="email" maxLength={160} {...bind('email')} />
                  <p className="mt-2 text-sm text-muted">{w.emailNote} <a href="/privacy" className="font-semibold text-teal underline underline-offset-4 hover:text-ocean">{menu.privacy}</a></p>
                </div>
              </div>
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label htmlFor="story-website">Website</label>
                <input id="story-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </div>
              {failure && <p role="alert" className="mt-6 text-sm font-medium text-[#9b2c1c]">{failure}</p>}
              <button type="submit" disabled={status === 'sending'} className="mt-8 min-h-12 bg-ocean px-7 font-medium text-sand transition-colors duration-200 hover:bg-teal disabled:cursor-wait disabled:opacity-70">
                {status === 'sending' ? 'Sending…' : w.send}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  )
}
