// Shared admin form controls.
import { useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { api } from '../lib/api'
import { shrink } from './photo'
import { img } from '../lib/media'

export const inputCls = (err) =>
  `mt-1.5 w-full rounded-md border bg-shell px-3 py-2.5 text-ink outline-none transition-colors focus:border-ocean focus:ring-2 focus:ring-ocean/15 ${
    err ? 'border-[#9b2c1c]' : 'border-ink/20'
  }`

export function Label({ htmlFor, children, hint }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-ink">
      {children}
      {hint && <span className="ml-1 font-normal text-muted">{hint}</span>}
    </label>
  )
}

export function Err({ id, children }) {
  if (!children) return null
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-[#9b2c1c]">
      {children}
    </p>
  )
}

export function Text({ label, hint, error, multiline, className = '', ...props }) {
  const id = useId()
  const Tag = multiline ? 'textarea' : 'input'
  return (
    <div className={className}>
      <Label htmlFor={id} hint={hint}>{label}</Label>
      <Tag id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} className={`${inputCls(error)} ${multiline ? 'min-h-28 resize-y' : 'min-h-11'}`} {...props} />
      <Err id={`${id}-e`}>{error}</Err>
    </div>
  )
}

export function Chips({ label, options, value, onChange, error }) {
  const id = useId()
  return (
    <div>
      <p id={id} className="text-sm font-semibold text-ink">{label}</p>
      <div role="group" aria-labelledby={id} className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => {
          const v = o.id ?? o
          const on = value.includes(v)
          return (
            <button
              key={v}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((x) => x !== v) : [...value, v])}
              className={`min-h-10 rounded-full border px-4 text-sm transition-colors ${on ? 'border-ocean bg-ocean text-sand' : 'border-ink/20 bg-shell text-ink hover:border-ocean'}`}
            >
              {o.label ?? o}
            </button>
          )
        })}
      </div>
      <Err>{error}</Err>
    </div>
  )
}

export function Button({ variant = 'primary', busy, children, className = '', ...props }) {
  const styles = {
    primary: 'bg-ocean text-sand hover:bg-teal',
    sun: 'bg-sun text-deep hover:bg-sand-2',
    ghost: 'border border-ink/20 text-ink hover:border-ocean hover:bg-ocean/5',
    danger: 'bg-[#9b2c1c] text-white hover:bg-[#7d2316]',
    quiet: 'text-ink hover:bg-ink/5',
  }
  return (
    <button
      type="button"
      disabled={busy || props.disabled}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    >
      {busy && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" aria-hidden="true" />}
      {children}
    </button>
  )
}

export function IconButton({ label, children, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-ink/10 disabled:opacity-30" {...props}>
      {children}
    </button>
  )
}

export const Icon = {
  up: <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>,
  down: <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 5v14M19 12l-7 7-7-7" /></svg>,
  x: <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>,
  plus: <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>,
  star: (on) => <svg className="h-4 w-4" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" /></svg>,
}

/** Photo picker: upload a file, or paste an Unsplash photo id / https URL. */
export function ImageInput({ label, value, onChange, error, compact = false }) {
  const id = useId()
  const file = useRef(null)
  const [busy, setBusy] = useState(false)
  const [upErr, setUpErr] = useState('')

  const upload = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(true)
    setUpErr('')
    try {
      const form = new FormData()
      form.append('file', await shrink(f), 'photo')
      const r = await api('/admin/upload', { method: 'POST', form })
      onChange(r.url)
    } catch (err) {
      setUpErr(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className={`mt-1.5 flex gap-3 ${compact ? 'items-center' : 'items-start'}`}>
        <div className={`shrink-0 overflow-hidden rounded-md border border-ink/15 bg-sand-2 ${compact ? 'h-14 w-20' : 'h-24 w-36'}`}>
          {value ? <img src={img(value, 300, 200)} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-xs text-muted">No photo</span>}
        </div>
        <div className="min-w-0 flex-1">
          <input
            id={id}
            value={value || ''}
            onChange={(e) => onChange(e.target.value.trim())}
            placeholder="Unsplash photo ID or image URL"
            aria-invalid={!!(error || upErr)}
            className={`${inputCls(error || upErr)} mt-0 min-h-10 text-sm`}
          />
          <div className="mt-2 flex items-center gap-2">
            <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} tabIndex={-1} aria-hidden="true" />
            <Button variant="ghost" busy={busy} onClick={() => file.current?.click()}>
              {busy ? 'Uploading…' : 'Upload photo'}
            </Button>
            {!compact && <span className="text-xs text-muted">JPG, PNG or WebP. Large photos are made smaller for you.</span>}
          </div>
        </div>
      </div>
      <Err>{upErr || error}</Err>
    </div>
  )
}

/** Two-step delete: first click asks, second confirms. */
export function ConfirmDelete({ onConfirm, what = 'this' }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  return asking ? (
    <span className="inline-flex items-center gap-1">
      <span className="text-sm text-[#9b2c1c]">Delete {what}?</span>
      <Button
        variant="danger"
        busy={busy}
        onClick={async () => {
          setBusy(true)
          try {
            await onConfirm()
          } finally {
            setBusy(false)
            setAsking(false)
          }
        }}
      >
        Delete
      </Button>
      <Button variant="quiet" onClick={() => setAsking(false)}>Cancel</Button>
    </span>
  ) : (
    <Button variant="quiet" className="text-[#9b2c1c]" onClick={() => setAsking(true)}>Delete</Button>
  )
}

/** Toasts for save results. */
export function useToast() {
  const [toast, setToast] = useState(null)
  const show = (text, tone = 'ok') => {
    setToast({ text, tone, id: Date.now() })
    setTimeout(() => setToast((t) => (t && Date.now() - t.id >= 3000 ? null : t)), 3200)
  }
  const node = (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[80] -translate-x-1/2" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.p
            key={toast.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className={`rounded-full px-5 py-3 text-sm font-semibold shadow-lg ${toast.tone === 'ok' ? 'bg-ocean text-sand' : 'bg-[#9b2c1c] text-white'}`}
          >
            {toast.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
  return [show, node]
}

/** Film picker: upload an MP4/WebM, or paste a direct https link to one. */
export function VideoInput({ label, hint, value, onChange, error }) {
  const id = useId()
  const file = useRef(null)
  const [busy, setBusy] = useState(false)
  const [upErr, setUpErr] = useState('')

  const upload = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (f.size > 40 * 1024 * 1024) {
      setUpErr('Films must be 40 MB or smaller. Try a shorter clip or a 1080p export.')
      return
    }
    setBusy(true)
    setUpErr('')
    try {
      const form = new FormData()
      form.append('file', f)
      const r = await api('/admin/upload-video', { method: 'POST', form })
      onChange(r.url)
    } catch (err) {
      setUpErr(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <Label htmlFor={id} hint={hint}>{label}</Label>
      <div className="mt-1.5 flex items-start gap-3">
        <div className="h-20 w-36 shrink-0 overflow-hidden rounded-md border border-ink/15 bg-deep">
          {value ? (
            <video key={value} src={value} muted loop autoPlay playsInline preload="metadata" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-xs text-sand/60">No film</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <input
            id={id}
            value={value || ''}
            onChange={(e) => onChange(e.target.value.trim())}
            placeholder="https://…/film.mp4"
            aria-invalid={!!(error || upErr)}
            className={`${inputCls(error || upErr)} mt-0 min-h-10 text-sm`}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input ref={file} type="file" accept="video/mp4,video/webm" className="sr-only" onChange={upload} tabIndex={-1} aria-hidden="true" />
            <Button variant="ghost" busy={busy} onClick={() => file.current?.click()}>
              {busy ? 'Uploading…' : 'Upload film'}
            </Button>
            {value && <Button variant="quiet" onClick={() => onChange('')}>Clear</Button>}
            <span className="text-xs text-muted">MP4 or WebM, up to 40 MB</span>
          </div>
        </div>
      </div>
      <Err>{upErr || error}</Err>
    </div>
  )
}
