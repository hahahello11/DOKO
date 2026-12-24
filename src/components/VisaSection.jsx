import { useContent } from '../lib/store'
import ChapterLine from './ChapterLine'
import { Heading, Lines } from './Rich'
import VisaCheck, { useVisaTrip } from './VisaCheck'

/** The visa checker on the home page. Its button carries the choice over to the Visas page. */
export default function VisaSection() {
  const { sections, words } = useContent().site
  const sec = sections.visa
  const state = useVisaTrip()
  return (
    <section id="visa" aria-labelledby="visa-title" className="relative bg-sand px-5 pb-24 pt-10 md:px-10 md:pb-40 md:pt-14">
      <div className="mx-auto max-w-[1600px]">
        <ChapterLine of="visa" title={sec.chapter} />
        <div className="grid gap-8 md:grid-cols-12 md:items-end">
          <h2 id="visa-title" className="display text-6xl text-ink md:col-span-8 md:text-8xl"><Heading h={sec} /></h2>
          <p className="max-w-md text-muted md:col-span-4"><Lines text={sec.intro} /></p>
        </div>
        <div className="mt-14 md:mt-20">
          <VisaCheck
            state={state}
            action={
              <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
                <a href={`/visa?${new URLSearchParams(state.trip)}#ask`} className="flex min-h-12 items-center bg-brass px-7 font-medium text-deep transition-colors duration-200 hover:bg-sand">{words.visa.handle}</a>
                <a href="/visa" className="link-underline text-sand/85 hover:text-sand">{words.visa.more}</a>
              </div>
            }
          />
        </div>
      </div>
    </section>
  )
}
