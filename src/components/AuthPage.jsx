import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { api } from '../lib/api'
import { useAuth, useContent } from '../lib/store'
import { img } from '../lib/media'
import { navigate } from '../lib/nav'
import { checkPassword } from '../lib/password'

const ease = [0.16, 1, 0.3, 1]

// Each page borrows a different cover photo.
const PHOTO = { login: 1, signup: 3, forgot: 5, reset: 7 }
const codeInLink = () => new URLSearchParams(window.location.hash.slice(1)).get('token') || ''

function Field({ id, label, error, describedBy, className = '', ...props }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block font-medium text-ink">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={[describedBy, error && `${id}-err`].filter(Boolean).join(' ') || undefined}
        className={`mt-2 min-h-12 w-full border-b-2 bg-transparent py-2 text-lg text-ink outline-none transition-colors focus:border-ocean ${error ? 'border-[#9b2c1c]' : 'border-ink/25'}`}
        {...props}
      />
      {error && <p id={`${id}-err`} role="alert" className="mt-2 text-sm font-medium text-[#9b2c1c]">{error}</p>}
    </div>
  )
}

/** What the password still needs. Each line is ticked as soon as it is met. */
function PasswordNeeds({ id, value, words }) {
  return (
    <div id={id} className="mt-3 text-sm text-muted">
      <p>{words.pwNeeds}</p>
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {checkPassword(value).map(({ word, ok }) => (
          <li key={word} className={`flex items-center gap-2 ${ok ? 'font-semibold text-teal' : ''}`}>
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              {ok ? <path d="M4 12.5 9.5 18 20 6.5" /> : <circle cx="12" cy="12" r="7" strokeWidth="2" />}
            </svg>
            <span>{words[word]}{ok && <span className="sr-only"> ✓</span>}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** `needs` holds the wording of the password rules, where a new password is chosen. */
function PasswordField({ id, label, value, onChange, error, needs, autoComplete }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Field id={id} label={label} type={show ? 'text' : 'password'} value={value} onChange={onChange} error={error} describedBy={needs && `${id}-needs`} autoComplete={autoComplete} required />
      {needs && <PasswordNeeds id={`${id}-needs`} value={value} words={needs} />}
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-pressed={show}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-0 top-8 flex h-11 items-center px-2 text-sm font-semibold text-teal hover:text-ocean"
      >
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}

function SubmitButton({ busy, children, busyText = 'Please wait…' }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="flex min-h-12 w-full items-center justify-center gap-3 btn btn-main px-7 font-medium disabled:cursor-wait disabled:opacity-70"
    >
      {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-sand/30 border-t-sand" aria-hidden="true" />}
      {busy ? busyText : children}
    </button>
  )
}

export default function AuthPage({ mode, params }) {
  const { user, signIn, signUp, refresh } = useAuth()
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)
  const heading = useRef(null)
  const { journeys, site } = useContent()
  const w = site.words.account
  const photo = journeys[PHOTO[mode] % journeys.length]
  const [token] = useState(codeInLink)
  const rawNext = params?.get('next') || ''
  const next = /^\/[\w-]*(\/[\w-]+)*$/.test(rawNext) ? rawNext : '/account' // only in-site routes
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }))

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    setErrors({})
    setMessage('')
    setDone('')
  }, [mode])

  // Already signed in: nothing to do here.
  useEffect(() => {
    if (user && (mode === 'login' || mode === 'signup')) navigate(next, { replace: true })
  }, [user, mode, next])

  const choosing = mode === 'signup' || mode === 'reset' // a new password: the rules apply
  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    const errs = {}
    if (mode === 'signup' && !f.name.trim()) errs.name = 'Please tell us your name.'
    if (mode !== 'reset' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) errs.email = 'Enter a valid email, like you@example.com.'
    if (mode === 'login' && !f.password) errs.password = 'Enter a password.'
    const missing = choosing ? checkPassword(f.password).filter((x) => !x.ok) : []
    if (missing.length) errs.password = `${w.pwNeeds} ${missing.map((x) => w[x.word]).join(' · ')}`
    setErrors(errs)
    setMessage('')
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      if (mode === 'login') await signIn(f.email, f.password)
      if (mode === 'signup') await signUp(f.name, f.email, f.password)
      if (mode === 'forgot') {
        const r = await api('/auth/forgot', { method: 'POST', body: { email: f.email } })
        setDone(r.message)
      }
      if (mode === 'reset') {
        await api('/auth/reset', { method: 'POST', body: { token, password: f.password } })
        await refresh()
        navigate('/account', { replace: true })
      }
    } catch (err) {
      setErrors(err.errors || {})
      setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main id="main" tabIndex={-1} className="grid min-h-[100svh] bg-sand outline-none lg:grid-cols-2">
      <div className="grain relative hidden overflow-hidden bg-deep lg:block">
        <motion.img
          key={photo.slug}
          src={img(photo.image, 1400)}
          alt=""
          initial={{ scale: 1.12, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.6, ease }}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-deep/85 via-deep/10 to-deep/40" />
        <div className="absolute inset-x-0 bottom-0 p-10 text-sand">
          <p className="display max-w-md text-5xl leading-[1.02]">
            {w.photoLine} <em>{w.photoAccent}</em>
          </p>
          <p className="eyebrow mt-6 text-sand/70">{photo.place}, {photo.region}</p>
        </div>
      </div>

      <div className="flex items-center px-5 pb-16 pt-32 md:px-16">
        <div className="mx-auto w-full max-w-md">
          <p className="eyebrow text-teal">{w[`${mode}Over`]}</p>
          <h1 ref={heading} tabIndex={-1} className="display mt-4 text-5xl text-ink outline-none md:text-6xl">
            {w[mode]}
          </h1>

          {mode === 'forgot' && done ? (
            <div role="status" className="mt-10 border-t border-ink/15 pt-8">
              <p className="text-lg text-ink">{done}</p>
              <a href="/login" className="link-underline mt-6 inline-block font-semibold text-teal">Back to sign in</a>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-10 space-y-7">
              {mode === 'reset' && !token && (
                <p role="alert" className="text-sm font-medium text-[#9b2c1c]">This link is missing its reset code. Request a new link below.</p>
              )}
              {mode === 'signup' && <Field id="name" label="Full name" autoComplete="name" value={f.name} onChange={set('name')} error={errors.name} required />}
              {mode !== 'reset' && <Field id="email" label="Email" type="email" autoComplete="email" value={f.email} onChange={set('email')} error={errors.email} required />}
              {mode !== 'forgot' && (
                <PasswordField
                  id="password"
                  label={mode === 'reset' ? 'New password' : 'Password'}
                  value={f.password}
                  onChange={set('password')}
                  error={errors.password}
                  needs={choosing ? w : undefined}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
              )}
              {mode === 'login' && (
                <p className="-mt-3 text-right text-sm">
                  <a href="/forgot" className="link-underline text-teal">Forgot your password?</a>
                </p>
              )}
              {message && !Object.keys(errors).length && (
                <p role="alert" className="rounded-sm border border-[#9b2c1c]/30 bg-[#9b2c1c]/5 px-4 py-3 text-sm font-medium text-[#9b2c1c]">{message}</p>
              )}
              <SubmitButton busy={busy}>
                {{ login: 'Sign in', signup: 'Create account', forgot: 'Send reset link', reset: 'Save new password' }[mode]}
              </SubmitButton>
            </form>
          )}

          <p className="mt-10 text-sm text-muted">
            {mode === 'login' && (
              <>{w.newHere} <a href={`/signup${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`} className="link-underline font-semibold text-teal">Create an account</a></>
            )}
            {mode === 'signup' && (
              <>Already travelling with us? <a href={`/login${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`} className="link-underline font-semibold text-teal">Sign in</a></>
            )}
            {(mode === 'forgot' || mode === 'reset') && (
              <>Remembered it? <a href="/login" className="link-underline font-semibold text-teal">Sign in</a></>
            )}
          </p>
        </div>
      </div>
    </main>
  )
}
