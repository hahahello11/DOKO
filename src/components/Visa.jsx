// The Visas page: the checker, how the service works, and a form that already knows the trip.
import { useEffect, useMemo } from 'react'
import { scrollToId } from '../lib/scroll'
import { useContent } from '../lib/store'
import { EnquiryForm } from './Enquiry'
import PageHeader from './PageHeader'
import VisaCheck, { useVisaTrip } from './VisaCheck'

export default function Visa({ params }) {
  const { pages, words } = useContent().site
  const page = pages.visa
  const state = useVisaTrip({ from: params.get('from') ?? undefined, to: params.get('to') ?? undefined, purpose: params.get('purpose') })
  const { from, to, purpose } = state.trip
  const preset = useMemo(() => ({ from, to, purpose }), [from, to, purpose])
  useEffect(() => {
    // After the page curtain has lifted, which also returns the page to its top.
    if (window.location.hash !== '#ask') return
    const id = setTimeout(() => scrollToId('ask', { immediate: true }), 350)
    return () => clearTimeout(id)
  }, [])

  return (
    <main id="main" tabIndex={-1} className="bg-sand outline-none">
      <PageHeader eyebrow={words.menu.visa} title={page.title} intro={page.intro} />
      <section aria-label={words.menu.visa} className="px-5 py-14 md:px-10 md:py-24">
        <div className="mx-auto max-w-[1600px]">
          <VisaCheck state={state} headingLevel="h2" action={<button type="button" onClick={() => scrollToId('ask')} className="min-h-12 bg-brass px-7 font-medium text-deep transition-colors duration-200 hover:bg-sand">{words.visa.handle}</button>} />
        </div>
      </section>
      {page.steps.length > 0 && (
        <section aria-labelledby="visa-steps" className="bg-shell px-5 py-16 md:px-10 md:py-24">
          <div className="mx-auto max-w-[1600px]">
            <h2 id="visa-steps" className="display text-5xl text-ink md:text-7xl">{page.stepsTitle}</h2>
            <ol className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {page.steps.map((s, i) => (
                <li key={i} className="border-t border-ink/20 pt-5">
                  <span className="display text-3xl text-brass-deep" aria-hidden="true">{i + 1}</span>
                  <h3 className="mt-3 text-xl font-semibold text-ink">{s.title}</h3>
                  <p className="mt-2 text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
      <section id="ask" aria-labelledby="visa-ask" className="scroll-mt-16 px-5 py-16 md:px-10 md:py-24">
        <div className="mx-auto grid max-w-[1600px] gap-10 lg:grid-cols-12">
          <h2 id="visa-ask" className="display text-5xl text-ink md:text-7xl lg:col-span-5">{page.formTitle}</h2>
          <div className="self-start rounded-sm bg-shell p-6 md:p-10 lg:col-span-7"><EnquiryForm service="visa" preset={preset} /></div>
        </div>
      </section>
    </main>
  )
}
