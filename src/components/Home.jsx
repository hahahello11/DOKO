import { useEffect } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useContent } from '../lib/store'
import Hero from './Hero'
import VisaSection from './VisaSection'
import RecentTours from './RecentTours'
import Atlas from './Atlas'
import Destinations from './Destinations'
import Journeys from './Journeys'
import Itinerary from './Itinerary'
import Experiences from './Experiences'
import Testimonials from './Testimonials'
import Planner from './Planner'

export default function Home({ ready, onReady, onOpen, preset, clearPreset }) {
  const { testimonials, experiences, site, chapters } = useContent()
  // Remount the hero when the admin changes the film list.
  const filmsKey = site.hero.clips.map((c) => c.video + c.small).join('|')
  useEffect(() => {
    // Let pinned sections measure after fonts/images settle, then hand back to App.
    const id = setTimeout(onReady, 60)
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
    return () => clearTimeout(id)
  }, [onReady])

  return (
    <>
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero key={filmsKey} ready={ready} />
        {chapters.visa && <VisaSection />}
        {chapters.recent && <RecentTours />}
        <Destinations onOpen={onOpen} />
        <Atlas onOpen={onOpen} />
        <Journeys onOpen={onOpen} />
        <Itinerary onOpen={onOpen} />
        {experiences.length > 0 && <Experiences />}
        {testimonials.length > 0 && <Testimonials />}
        <Planner preset={preset} clearPreset={clearPreset} />
      </main>
    </>
  )
}
