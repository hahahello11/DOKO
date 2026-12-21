// Editable site-wide content. These are the launch defaults; the admin's saved
// changes (Site content tab) are layered on top by the server and the browser.
//
// Headings use { before, accent, after }: `accent` is the italic, coloured part.
// A line break inside any text ("\n") becomes a line break on the page.
// "{count}" becomes the number of live journeys, "{Count}" the number in words.

export const SITE_DEFAULTS = {
  brand: {
    name: 'DOKO Tours & Travels',
    since: '2009',
    about: 'DOKO Tours & Travels. Small-group journeys since 2009, led by people from the places you visit.',
    email: 'hello@doko.travel',
    phone: '+977 1 555 0199',
    offices: 'Kathmandu · Lisbon',
    loading: 'Unpacking the map, folding the itinerary, checking the weather in Patagonia.',
  },
  seo: {
    title: 'DOKO Tours & Travels: Go where the map goes quiet',
    description:
      'Slow, small-group journeys to the Himalaya, Patagonia, Iceland, Kyoto, the Sahara and beyond. Plan your next adventure with DOKO Tours & Travels.',
  },
  hero: {
    chapter: 'Departure',
    line1: 'Go where',
    line2: 'the map',
    line3: 'goes quiet.',
    subtitle: 'Small-group journeys to the far, slow and wild corners of the world: {count} regions, each led by guides who were born there.',
    poster: '1495385645691-cdb15d6899b3',
    seconds: 5,
    clips: [
      {
        label: 'Coast',
        caption: 'Coastline at golden hour',
        video: 'https://videos.pexels.com/video-files/1093662/1093662-hd_1920_1080_30fps.mp4',
        small: '',
        bright: false,
        credit: 'Pexels',
      },
      {
        label: 'Mountains',
        caption: 'Ama Dablam, Khumbu',
        video: 'https://videos.pexels.com/video-files/29632693/12750546_1920_1080_25fps.mp4',
        small: 'https://videos.pexels.com/video-files/29632693/12750545_1280_720_25fps.mp4',
        bright: true,
        credit: 'Chandra Man Dongol / Pexels',
      },
      {
        label: 'Desert',
        caption: 'Camel caravan, Sahara',
        video: 'https://videos.pexels.com/video-files/34535419/14632515_1920_1080_60fps.mp4',
        small: 'https://videos.pexels.com/video-files/34535419/14632514_1280_720_60fps.mp4',
        bright: true,
        credit: 'Ahmed / Pexels',
      },
    ],
  },
  manifesto: {
    chapter: 'Our way',
    text: 'We plan journeys the way a documentary is filmed: patiently, at first light, with people who know the place. Fewer stops, longer stays, and time to look properly.',
    image1: '1544735716-392fe2489ffa',
    alt1: 'Prayer flags on a stupa beneath Himalayan peaks',
    image2: '1569314516237-411aa03c2a44',
    alt2: 'Cliffside houses of Positano facing the sea',
    caption2: 'Positano, from the Path of the Gods.',
    stats: [
      { value: '17', label: 'years on the trail' },
      { value: '12', label: 'travellers, at most' },
      { value: '96%', label: 'travel with us again' },
    ],
  },
  sections: {
    destinations: {
      chapter: 'Destinations',
      before: '{Count} places\n',
      accent: 'we love.',
      after: '',
      intro: 'From the high Khumbu to the Namib, these are the places we have walked for years. Scroll along the strip and pick one to see its journey.',
    },
    atlas: {
      chapter: 'The Atlas',
      before: 'One long line\n',
      accent: 'around the world.',
      after: '',
      intro: 'Select a pin, or tab through them, to see what is waiting there. The gold line traces every route we run{route}.',
    },
    journeys: { chapter: 'Journeys', before: 'Tours, ', accent: 'written slowly.', after: '' },
    itinerary: { chapter: 'A detailed itinerary' },
    experiences: { chapter: 'Travel experiences', before: 'The parts that ', accent: 'aren’t', after: ' on the itinerary.' },
    testimonials: { chapter: 'Voices from the road' },
    planner: { chapter: 'Trip planner', before: 'Sketch your journey. ', accent: 'We’ll draw the map.', after: '' },
    footer: { chapter: 'The next one', before: 'Where to ', accent: 'next?', after: '' },
  },
  booking: {
    depositNote: 'A $500 deposit holds your place, refundable up to 60 days before departure.',
    noDates: 'New dates are being set. Tell us when you would like to travel and we will plan around you.',
  },
  planner: {
    paces: [
      { id: 'gentle', label: 'Gentle', hint: 'Short walks, long lunches' },
      { id: 'balanced', label: 'Balanced', hint: 'Active days, easy evenings' },
      { id: 'bold', label: 'Bold', hint: 'High passes, early starts' },
    ],
    comforts: [
      { id: 'expedition', label: 'Expedition', hint: 'Camps & teahouses', factor: 0.85 },
      { id: 'boutique', label: 'Boutique', hint: 'Characterful small stays', factor: 1 },
      { id: 'luxury', label: 'Luxury', hint: 'The finest in each place', factor: 1.45 },
    ],
  },
  newsletter: {
    title: 'Field notes, once a month',
    text: 'New routes, early departures, and no spam.',
    thanks: 'You’re on the list. The first letter arrives soon.',
  },
}

const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty']

/** Replace {count} / {Count} with the number of live journeys. */
export const fillCount = (text = '', n = 0) => {
  const word = WORDS[n] ?? String(n)
  return text.replaceAll('{Count}', word).replaceAll('{count}', word.toLowerCase())
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v)

/** Deep-merge saved values over defaults. Arrays from `saved` replace defaults wholesale. */
export function mergeSite(saved, base = SITE_DEFAULTS) {
  if (!isObj(saved)) return base
  const out = {}
  for (const k of Object.keys(base)) {
    const b = base[k]
    const s = saved[k]
    if (isObj(b)) out[k] = mergeSite(s, b)
    else if (Array.isArray(b)) out[k] = Array.isArray(s) ? s : b
    else out[k] = s === undefined || s === null ? b : s
  }
  return out
}
