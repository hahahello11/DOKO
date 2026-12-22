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
    hours: 'Monday to Friday, 9:00 to 17:30',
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
      intro: 'From the high Khumbu to the Namib, these are the places we have walked for years. Pick one to see its journey.',
      seconds: 5,
    },
    atlas: {
      chapter: 'The Atlas',
      before: 'One long line\n',
      accent: 'around the world.',
      after: '',
      intro: 'Select a pin, or tab through them, to see what is waiting there. The gold line traces every route we run{route}.',
    },
    journeys: { chapter: 'Journeys', before: 'Tours, ', accent: 'written slowly.', after: '', seconds: 8, perPage: 6 },
    itinerary: { chapter: 'A detailed itinerary', pick: 'Show the plan for' },
    experiences: { chapter: 'Travel experiences', before: 'The parts that ', accent: 'aren’t', after: ' on the itinerary.' },
    testimonials: { chapter: 'Voices from the road', seconds: 8 },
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
  // Inner pages. In `body`: a blank line starts a paragraph, "## " a heading, "- " a list item.
  pages: {
    tours: {
      before: 'Every journey, ',
      accent: 'in one place.',
      after: '',
      intro: 'Choose a country, or start with what you would like to do when you get there.',
    },
    about: {
      title: 'We would rather know one valley well.',
      intro: 'DOKO is a small travel company. We plan journeys for groups of twelve at most, with guides who live where they lead.',
      photo: '1544735716-392fe2489ffa',
      photoAlt: 'Prayer flags on a stupa beneath Himalayan peaks',
      body: `## Where the name comes from
A doko is the woven basket people in Nepal carry on their backs. It holds firewood, vegetables, sometimes a sleeping child. It is plain, strong and made by hand, which is how we like to plan a trip.

## How we work
You talk to one person from the first message until you are home again. They will ask how you like to travel, suggest a route and keep changing it until it feels right.

- Small groups, or a private departure for just your party
- Local guides who are paid properly and on time
- Fewer stops and longer stays
- Plain answers about cost, difficulty and weather

## What we can help with
Most people come to us for a complete journey. We can also look after the parts around it: flights, hotels, a car, visa paperwork and travel insurance.`,
    },
    contact: {
      title: 'Talk to a person.',
      intro: 'Write to us about a journey, a date or a question that is keeping you from booking. We usually reply within one working day.',
      offices: [
        { city: 'Kathmandu', address: 'Street address to be added', phone: '+977 1 555 0199', email: '' },
        { city: 'Lisbon', address: 'Street address to be added', phone: '', email: '' },
      ],
    },
    services: {
      title: 'The parts around the journey.',
      intro: 'Tell us what you need and we will come back with options and prices. Nothing is booked or charged until you say yes.',
      items: [
        { id: 'flights', label: 'Flights', text: 'International and domestic fares, including awkward connections and stopovers.' },
        { id: 'hotels', label: 'Hotels', text: 'A place to stay before, after or between journeys.' },
        { id: 'car', label: 'Car hire', text: 'A car on its own, or with a driver who knows the road.' },
        { id: 'visa', label: 'Visa help', text: 'Which papers you need, and a check of your forms before you send them.' },
        { id: 'insurance', label: 'Travel insurance', text: 'Cover suited to your route, including treks at altitude.' },
      ],
    },
    faq: {
      title: 'Good questions.',
      intro: 'The things people ask us most. If yours is not here, write to us.',
      questions: [
        { q: 'How do I book a journey?', a: 'Send a request from the trip planner or a journey page. We reply with a draft itinerary and a price. Once you are happy with both, a deposit holds your place.' },
        { q: 'Can I travel privately?', a: 'Yes. Any journey can run as a private departure on dates that suit you. The price depends on the size of your party.' },
        { q: 'How fit do I need to be?', a: 'Each journey shows a level. Easy means short walks. Moderate means several hours on your feet most days. Challenging means long days, often at altitude.' },
        { q: 'What does the price include?', a: 'Every journey page lists what is included. International flights, visas, insurance and personal spending are extra unless the page says otherwise.' },
        { q: 'Do you arrange flights?', a: 'We can. Use the flights form on the Services page and we will send options with prices.' },
        { q: 'Do I need travel insurance?', a: 'Yes, for every journey. For treks, check that your policy covers the altitude you will reach and helicopter evacuation.' },
        { q: 'Who sorts out my visa?', a: 'You apply for your own visa. We tell you what is needed and check your paperwork. Rules change, so always confirm with the embassy too.' },
        { q: 'Can children come?', a: 'Many journeys suit families. Choose Family on the Tours page, and tell us their ages so we can adjust the pace.' },
        { q: 'What if I need to cancel?', a: 'Tell us as early as you can. The deposit is refundable up to 60 days before departure. After that it depends on what our partners can return.' },
      ],
    },
    terms: {
      title: 'Booking terms.',
      updated: 'Draft wording, to be reviewed before launch',
      body: `## Booking and payment
Your place is held once we have received your deposit and confirmed it in writing. The confirmation shows the balance and the date it is due.

## Prices
Prices are per person and are fixed once your booking is confirmed. Website prices and planner estimates are a guide until then.

## If you cancel
Please cancel in writing. The deposit is refundable up to 60 days before departure. After that we return whatever we can recover from hotels, airlines and guides.

## If we change or cancel
Weather, strikes and closed roads sometimes change a plan. We will offer the closest alternative we can. If we cancel a departure before it begins, you can move to another date or have your money back.

## Passports, visas and health
You are responsible for a valid passport, the right visas and any vaccinations. We are glad to help you work out what applies.

## Insurance
Travel insurance is required on every journey and must cover medical care and evacuation.

## Other companies
Flights, hotels and hire cars are also covered by the terms of the companies that provide them.`,
    },
    privacy: {
      title: 'Your details, and what we do with them.',
      updated: 'Draft wording, to be reviewed before launch',
      body: `## What we collect
What you type into our forms: your name, contact details and travel plans. If you create an account, we also keep your saved journeys and requests.

## Why we need it
To answer you, plan your journey and run it safely. We send the newsletter only if you sign up for it.

## Who sees it
Our own team, and the guides, hotels and airlines who need it for your trip. We do not sell your details.

## Cookies
We use one cookie to keep you signed in. Photographs, films and fonts may load from other companies’ servers, which can see your IP address.

## Your choices
Write to us to see, correct or delete what we hold about you.`,
    },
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
