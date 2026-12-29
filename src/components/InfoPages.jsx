// About, Contact, FAQ, Terms and Privacy. All wording comes from the admin (Site content).
import { useMemo } from 'react'
import { fullDate } from '../lib/estimate'
import { img } from '../lib/media'
import { useArriveAt } from '../lib/scroll'
import { useContent } from '../lib/store'
import { waLink } from '../lib/whatsapp'
import { EnquiryForm } from './Enquiry'
import PageHeader from './PageHeader'
import { Prose } from './Rich'

const link = 'font-semibold text-teal underline underline-offset-4 hover:text-ocean'
const tel = (p) => `tel:${p.replace(/[^\d+]/g, '')}`

function About({ page, goTo, words }) {
  return (
    <section className="px-5 py-16 md:px-10 md:py-28">
      <div className="mx-auto grid max-w-[1600px] gap-12 lg:grid-cols-12">
        <img src={img(page.photo, 1000, 1250)} alt={page.photoAlt} className="aspect-[4/5] w-full rounded-sm object-cover lg:col-span-5" fetchPriority="high" />
        <div className="lg:col-span-6 lg:col-start-7">
          <Prose text={page.body} />
          <div className="mt-12 flex flex-wrap gap-3">
            <button type="button" onClick={() => goTo('planner')} className="min-h-12 btn btn-main px-7 font-medium">{words.menu.plan}</button>
            <a href="/tours" className="flex min-h-12 items-center btn border border-ink/25 px-7 font-medium text-ink hover:border-ocean">{words.buttons.allTours}</a>
          </div>
        </div>
      </div>
    </section>
  )
}

function Offices({ offices, w }) {
  return (
    <div className="mx-auto mt-16 max-w-[1600px] md:mt-24">
      <h2 className="display text-4xl text-ink md:text-5xl">{w.offices}</h2>
      <ul className="mt-8 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
        {offices.map((o, i) => (
          <li key={i} className={`border-t-2 pt-5 ${o.main ? 'border-ocean' : 'border-ink/15'}`}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <h3 className="display text-3xl text-ink">{o.country || o.city}</h3>
              {o.main && offices.length > 1 && <span className="rounded-full bg-ocean px-3 py-1 text-xs font-semibold text-sand">{w.mainOffice}</span>}
            </div>
            <div className="mt-4 space-y-1 text-lg">
              {o.name && <p className="font-semibold text-ink">{o.name}</p>}
              {o.phone && <p><a className={link} href={tel(o.phone)}>{o.phone}</a></p>}
              {o.email && <p className="break-words"><a className={link} href={`mailto:${o.email}`}>{o.email}</a></p>}
            </div>
            {(o.address || (o.country && o.city)) && <p className="mt-3 max-w-xs text-muted">{o.address || o.city}</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Contact({ page, brand, words, tour }) {
  const w = words.enquiry
  // From an upcoming tour's button: the message already says which one.
  const { title, date, until } = tour || {}
  const { message } = words.upcoming
  useArriveAt('write')
  const preset = useMemo(() => (title ? { message: message.replaceAll('{title}', title).replaceAll('{date}', fullDate(date, until)) } : undefined), [title, date, until, message])
  return (
    <section className="px-5 py-16 md:px-10 md:py-24">
      <div className="mx-auto grid max-w-[1600px] gap-14 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <dl className="space-y-6">
            {brand.email && <div><dt className="text-sm text-muted">{words.planner.email}</dt><dd className="mt-1 text-lg"><a className={link} href={`mailto:${brand.email}`}>{brand.email}</a></dd></div>}
            {brand.phone && <div><dt className="text-sm text-muted">{w.phone}</dt><dd className="mt-1 text-lg"><a className={link} href={tel(brand.phone)}>{brand.phone}</a></dd></div>}
            {waLink(brand.whatsapp) && <div><dt className="text-sm text-muted">{words.whatsapp.whatsapp}</dt><dd className="mt-1 text-lg"><a className={link} href={waLink(brand.whatsapp)} target="_blank" rel="noopener noreferrer">{words.whatsapp.chat}</a></dd></div>}
            {brand.hours && <div><dt className="text-sm text-muted">{w.hours}</dt><dd className="mt-1 text-lg text-ink">{brand.hours}</dd></div>}
          </dl>
          {brand.facebook && <p className="mt-6 text-lg"><a className={link} href={brand.facebook} target="_blank" rel="noopener noreferrer">{w.facebook}</a></p>}
        </div>
        <div id="write" className="scroll-mt-24 self-start outline-none rounded-sm bg-shell p-6 md:p-10 lg:col-span-7 lg:col-start-6">
          <h2 className="display mb-8 text-4xl text-ink">{tour ? tour.title : w.contactForm}</h2>
          <EnquiryForm service="general" preset={preset} />
        </div>
      </div>
      {page.offices.length > 0 && <Offices offices={page.offices} w={w} />}
    </section>
  )
}

function Faq({ page, words }) {
  return (
    <section className="px-5 py-16 md:px-10 md:py-24">
      <div className="mx-auto max-w-4xl">
        <div className="border-t border-ink/15">
          {page.questions.map((x, i) => (
            <details key={i} className="group border-b border-ink/15 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-xl font-semibold text-ink hover:text-teal">
                {x.q}
                <svg className="h-5 w-5 shrink-0 transition-transform duration-300 group-open:rotate-45" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              </summary>
              <p className="max-w-2xl whitespace-pre-line pb-7 text-lg text-muted">{x.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-10 text-lg text-muted">{words.enquiry.wondering} <a href="/contact" className={link}>{words.enquiry.write}</a>.</p>
      </div>
    </section>
  )
}

export default function InfoPage({ name, goTo, params }) {
  const { site, upcoming } = useContent()
  const page = site.pages[name]
  return (
    <main id="main" tabIndex={-1} className="bg-sand outline-none">
      <PageHeader eyebrow={site.words.menu[name]} title={page.title} intro={page.intro || page.updated} />
      {name === 'about' && <About page={page} words={site.words} goTo={goTo} />}
      {name === 'contact' && <Contact page={page} words={site.words} brand={site.brand} tour={upcoming.find((t) => String(t.id) === params.get('tour'))} />}
      {name === 'faq' && <Faq page={page} words={site.words} />}
      {(name === 'terms' || name === 'privacy') && (
        <section className="px-5 py-16 md:px-10 md:py-24"><div className="mx-auto max-w-3xl"><Prose text={page.body} /></div></section>
      )}
    </main>
  )
}
