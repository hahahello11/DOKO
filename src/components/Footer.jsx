import { useState } from 'react'
import { credits } from '../data/options'
import { useContent } from '../lib/store'
import { waLink } from '../lib/whatsapp'
import { Heading } from './Rich'
import ChapterLine from './ChapterLine'
import { SITE_DEFAULTS } from '../data/site'
import { Logo } from './Logo'
import { BrandName } from './Nav'

export default function Footer({ goTo, chapter = false }) {
  const content = useContent()
  const site = content?.site ?? SITE_DEFAULTS
  const { brand, newsletter } = site
  const sec = site.sections.footer
  const { menu: w, buttons } = site.words
  const offices = brand.offices || [...new Set(site.pages.contact.offices.map((o) => o.city || o.country))].join(' · ')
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
    <footer className="grain relative overflow-hidden bg-deep px-5 pb-10 pt-10 text-sand md:px-10 md:pt-14">
      <div className="mx-auto max-w-[1600px]">
        {/* Chapters belong to the home page story, so other pages leave the line out. */}
        {chapter ? <ChapterLine of="footer" title={sec.chapter} light /> : <div className="h-14 md:h-20" />}
        <button onClick={() => goTo('planner')} className="group block text-left" aria-label="Where to next? Open the trip planner">
          <span className="display block text-[19vw] leading-[0.82] md:text-[13vw]">
            <Heading h={sec} accentClass="transition-colors duration-500 group-hover:text-brass" />
          </span>
        </button>

        <div className="mt-20 grid gap-12 border-t border-sand/15 pt-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <div className="flex items-center gap-4">
              <Logo className="h-20" detailed />
              <BrandName name={brand.short} tagline={w.tagline} />
            </div>
            <p className="mt-4 max-w-xs text-sm text-sand/70">
              {brand.about}
            </p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-[2fr_3fr] gap-6 text-sm md:col-span-4">
            <ul className="space-y-3">
              {[['destinations', w.destinations], ['atlas', w.atlas], ['planner', w.plan]].map(([id, l]) => (
                <li key={id}>
                  <a href={`/#${id}`} onClick={(e) => { e.preventDefault(); goTo(id) }} className="link-underline text-sand/85 hover:text-sand">{l}</a>
                </li>
              ))}
              {[['tours', w.allTours], ['visa', w.visa], ['services', w.services], ['about', w.about], ['contact', w.contact], ['faq', w.faq]].map(([to, l]) => (
                <li key={to}>
                  <a href={`/${to}`} className="link-underline text-sand/85 hover:text-sand">{l}</a>
                </li>
              ))}
            </ul>
            <ul className="space-y-3 text-sand/85">
              {brand.email && <li><a className="link-underline hover:text-sand" href={`mailto:${brand.email}`}>{brand.email}</a></li>}
              {brand.phone && <li><a className="link-underline hover:text-sand" href={`tel:${brand.phone.replace(/[^\d+]/g, '')}`}>{brand.phone}</a></li>}
              {waLink(brand.whatsapp) && <li><a className="link-underline hover:text-sand" href={waLink(brand.whatsapp)} target="_blank" rel="noopener noreferrer">{site.words.whatsapp.chat}</a></li>}
              {brand.facebook && <li><a className="link-underline hover:text-sand" href={brand.facebook} target="_blank" rel="noopener noreferrer">{site.words.enquiry.facebook}</a></li>}
              {offices && <li>{offices}</li>}
              {brand.hours && <li>{brand.hours}</li>}
            </ul>
          </nav>

          <form onSubmit={submit} noValidate className="relative md:col-span-4">
            <label htmlFor="news" className="font-semibold">{newsletter.title}</label>
            <p className="mt-1 text-sm text-sand/70">{newsletter.text}</p>
            {state === 'done' ? (
              <p role="status" className="mt-5 text-brass">{newsletter.thanks}</p>
            ) : (
              <>
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label htmlFor="news-website">Website</label>
                  <input id="news-website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                </div>
                <div className="mt-5 flex border-b border-sand/40 focus-within:border-brass">
                  <input
                    id="news"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setState('idle') }}
                    aria-invalid={state === 'error'}
                    aria-describedby={state === 'error' ? 'news-err' : undefined}
                    placeholder="you@example.com"
                    className="min-h-12 min-w-0 flex-1 bg-transparent text-sand outline-none placeholder:text-sand/50"
                  />
                  <button
                    type="submit"
                    disabled={state === 'sending'}
                    className="flex min-h-12 shrink-0 items-center gap-2 px-2 font-medium text-brass transition-colors hover:text-sand disabled:cursor-wait disabled:opacity-70"
                  >
                    {state === 'sending' && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brass/30 border-t-brass" aria-hidden="true" />}
                    {state === 'sending' ? 'Joining…' : buttons.subscribe}
                  </button>
                </div>
                {state === 'error' && <p id="news-err" role="alert" className="mt-2 text-sm text-brass">{message}</p>}
              </>
            )}
          </form>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-sand/15 pt-8 text-xs text-sand/60 md:flex-row md:justify-between">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 self-start">
            <span>© {new Date().getFullYear()} {brand.name}.</span>
            <a href="/admin" className="link-underline inline-flex min-h-6 items-center text-sand/70 transition-colors hover:text-sand">
              {w.staff}
            </a>
            {[['terms', w.terms], ['privacy', w.privacy]].map(([to, l]) => (
              <a key={to} href={`/${to}`} className="link-underline inline-flex min-h-6 items-center text-sand/70 transition-colors hover:text-sand">{l}</a>
            ))}
          </p>
          <details className="max-w-3xl md:text-right">
            <summary className="min-h-6 cursor-pointer text-sand/70 transition-colors hover:text-sand">{w.photoCredits}</summary>
            <p className="mt-3">Photography via Unsplash: {photographers.join(', ')}. {filmCredits && <>Films: {filmCredits}.</>}</p>
          </details>
        </div>
      </div>
    </footer>
  )
}
