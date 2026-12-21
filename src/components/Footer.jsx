import { useState } from 'react'
import { credits } from '../data/content'
import { useContent } from '../lib/store'
import { Heading } from './Rich'
import { SITE_DEFAULTS } from '../data/site'
import { Logo } from './Nav'

export default function Footer({ goTo }) {
  const content = useContent()
  const site = content?.site ?? SITE_DEFAULTS
  const { brand, newsletter } = site
  const sec = site.sections.footer
  const filmCredits = [...new Set(site.hero.clips.map((c) => c.credit).filter(Boolean))].join(', ')
  const photographers = [...new Set([...(content?.journeys || []).map((j) => j.credit).filter(Boolean), ...credits])]
  const [email, setEmail] = useState('')
  const [state, setState] = useState('idle') // idle | sending | done | error
  const [message, setMessage] = useState('')
  const [honeypot, setHoneypot] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    if (state === 'sending') return
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setMessage('Please enter a valid email address.')
      return setState('error')
    }
    setState('sending')
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, website: honeypot }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) throw new Error(data.message || 'Something went wrong. Please try again.')
      setState('done')
    } catch (err) {
      setMessage(err instanceof TypeError ? 'We could not reach our server. Please try again.' : err.message)
      setState('error')
    }
  }

  return (
    <footer className="grain relative overflow-hidden bg-deep px-5 pb-10 pt-24 text-sand md:px-10 md:pt-36">
      <div className="mx-auto max-w-[1600px]">
        <button onClick={() => goTo('planner')} className="group block text-left" aria-label="Where to next? Open the trip planner">
          <span className="eyebrow text-sea">Ch. 09: {sec.chapter}</span>
          <span className="display mt-6 block text-[19vw] leading-[0.82] md:text-[13vw]">
            <Heading h={sec} accentClass="text-sun transition-colors duration-500 group-hover:text-sand" />
          </span>
        </button>

        <div className="mt-20 grid gap-12 border-t border-sand/15 pt-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <div className="flex items-center gap-2">
              <Logo className="h-8 w-8" />
              <span className="font-bold tracking-[0.3em]">DOKO</span>
            </div>
            <p className="mt-4 max-w-xs text-sm text-sand/70">
              {brand.about}
            </p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 text-sm md:col-span-4">
            <ul className="space-y-3">
              {[['destinations', 'Destinations'], ['journeys', 'Journeys'], ['atlas', 'Atlas'], ['planner', 'Plan a trip']].map(([id, l]) => (
                <li key={id}>
                  <a href={`#${id}`} onClick={(e) => { e.preventDefault(); goTo(id) }} className="link-underline text-sand/85 hover:text-sand">{l}</a>
                </li>
              ))}
            </ul>
            <ul className="space-y-3 text-sand/85">
              {brand.email && <li><a className="link-underline hover:text-sand" href={`mailto:${brand.email}`}>{brand.email}</a></li>}
              {brand.phone && <li><a className="link-underline hover:text-sand" href={`tel:${brand.phone.replace(/[^\d+]/g, '')}`}>{brand.phone}</a></li>}
              {brand.offices && <li>{brand.offices}</li>}
            </ul>
          </nav>

          <form onSubmit={submit} noValidate className="relative md:col-span-4">
            <label htmlFor="news" className="font-semibold">{newsletter.title}</label>
            <p className="mt-1 text-sm text-sand/70">{newsletter.text}</p>
            {state === 'done' ? (
              <p role="status" className="mt-5 text-sun">{newsletter.thanks}</p>
            ) : (
              <>
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label htmlFor="news-website">Website</label>
                  <input id="news-website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                </div>
                <div className="mt-5 flex border-b border-sand/40 focus-within:border-sun">
                  <input
                    id="news"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setState('idle') }}
                    aria-invalid={state === 'error'}
                    aria-describedby={state === 'error' ? 'news-err' : undefined}
                    placeholder="you@example.com"
                    className="min-h-12 flex-1 bg-transparent text-sand outline-none placeholder:text-sand/50"
                  />
                  <button
                    type="submit"
                    disabled={state === 'sending'}
                    className="flex min-h-12 items-center gap-2 px-2 font-semibold text-sun transition-colors hover:text-sand disabled:cursor-wait disabled:opacity-70"
                  >
                    {state === 'sending' && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-sun/30 border-t-sun" aria-hidden="true" />}
                    {state === 'sending' ? 'Joining…' : 'Subscribe'}
                  </button>
                </div>
                {state === 'error' && <p id="news-err" role="alert" className="mt-2 text-sm text-sun">{message}</p>}
              </>
            )}
          </form>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-sand/15 pt-8 text-xs text-sand/60 md:flex-row md:justify-between">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>© {new Date().getFullYear()} {brand.name}.</span>
            <a href="#/admin" className="link-underline inline-flex min-h-6 items-center text-sand/70 transition-colors hover:text-sand">
              Staff sign-in
            </a>
          </p>
          <p className="max-w-3xl md:text-right">
            Photography via Unsplash: {photographers.join(', ')}. {filmCredits && <>Films: {filmCredits}.</>}
          </p>
        </div>
      </div>
    </footer>
  )
}
