// The home page's chapters, in order. Hidden ones are skipped, so the numbers never have gaps.
const ORDER = ['hero', 'visa', 'recent', 'destinations', 'atlas', 'journeys', 'itinerary', 'experiences', 'testimonials', 'planner', 'footer']

export function chapterNumbers({ site, experiences, testimonials }) {
  const hidden = {
    visa: !site.sections.visa.show,
    recent: !site.sections.recent.show || !site.recent.photos.length,
    experiences: !site.sections.experiences.show || !experiences.length,
    testimonials: !testimonials.length,
  }
  return Object.fromEntries(ORDER.filter((k) => !hidden[k]).map((k, i) => [k, String(i + 1).padStart(2, '0')]))
}
