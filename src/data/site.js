// Editable site-wide content. These are the launch defaults; the admin's saved
// changes (Site content tab) are layered on top by the server and the browser.
//
// Headings use { before, accent, after }: `accent` is the italic, coloured part.
// A line break inside any text ("\n") becomes a line break on the page.
// "{count}" becomes the number of live journeys, "{Count}" the number in words.

// The countries offered in the visa checker, in alphabetical order.
const COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Antigua and Barbuda', 'Argentina', 'Armenia', 'Australia',
  'Austria', 'Azerbaijan', 'Bahamas', 'Bahrain', 'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize',
  'Benin', 'Bhutan', 'Bolivia', 'Bosnia and Herzegovina', 'Botswana', 'Brazil', 'Brunei', 'Bulgaria', 'Burkina Faso',
  'Burundi', 'Cambodia', 'Cameroon', 'Canada', 'Cape Verde', 'Central African Republic', 'Chad', 'Chile', 'China',
  'Colombia', 'Comoros', 'Congo', 'Congo (Democratic Republic)', 'Costa Rica', 'Croatia', 'Cuba', 'Cyprus', 'Czechia',
  'Denmark', 'Djibouti', 'Dominica', 'Dominican Republic', 'Ecuador', 'Egypt', 'El Salvador', 'Equatorial Guinea', 'Eritrea',
  'Estonia', 'Eswatini', 'Ethiopia', 'Fiji', 'Finland', 'France', 'Gabon', 'Gambia', 'Georgia',
  'Germany', 'Ghana', 'Greece', 'Grenada', 'Guatemala', 'Guinea', 'Guinea-Bissau', 'Guyana', 'Haiti',
  'Honduras', 'Hong Kong', 'Hungary', 'Iceland', 'India', 'Indonesia', 'Iran', 'Iraq', 'Ireland',
  'Israel', 'Italy', 'Ivory Coast', 'Jamaica', 'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Kiribati',
  'Kosovo', 'Kuwait', 'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon', 'Lesotho', 'Liberia', 'Libya',
  'Liechtenstein', 'Lithuania', 'Luxembourg', 'Macau', 'Madagascar', 'Malawi', 'Malaysia', 'Maldives', 'Mali',
  'Malta', 'Marshall Islands', 'Mauritania', 'Mauritius', 'Mexico', 'Micronesia', 'Moldova', 'Monaco', 'Mongolia',
  'Montenegro', 'Morocco', 'Mozambique', 'Myanmar', 'Namibia', 'Nauru', 'Nepal', 'Netherlands', 'New Zealand',
  'Nicaragua', 'Niger', 'Nigeria', 'North Korea', 'North Macedonia', 'Norway', 'Oman', 'Pakistan', 'Palau',
  'Palestine', 'Panama', 'Papua New Guinea', 'Paraguay', 'Peru', 'Philippines', 'Poland', 'Portugal', 'Qatar',
  'Romania', 'Russia', 'Rwanda', 'Saint Kitts and Nevis', 'Saint Lucia', 'Saint Vincent and the Grenadines', 'Samoa', 'San Marino', 'Sao Tome and Principe',
  'Saudi Arabia', 'Senegal', 'Serbia', 'Seychelles', 'Sierra Leone', 'Singapore', 'Slovakia', 'Slovenia', 'Solomon Islands',
  'Somalia', 'South Africa', 'South Korea', 'South Sudan', 'Spain', 'Sri Lanka', 'Sudan', 'Suriname', 'Sweden',
  'Switzerland', 'Syria', 'Taiwan', 'Tajikistan', 'Tanzania', 'Thailand', 'Timor-Leste', 'Togo', 'Tonga',
  'Trinidad and Tobago', 'Tunisia', 'Turkey', 'Turkmenistan', 'Tuvalu', 'Uganda', 'Ukraine', 'United Arab Emirates', 'United Kingdom',
  'United States', 'Uruguay', 'Uzbekistan', 'Vanuatu', 'Vatican City', 'Venezuela', 'Vietnam', 'Yemen', 'Zambia',
  'Zimbabwe',
]

const visaRule = (from, to, kind) => ({ from, to, purpose: '', kind, stay: '', time: '', fee: '', papers: '', note: '', checked: '', confirmed: false })

export const SITE_DEFAULTS = {
  brand: {
    name: 'DOKO Tours & Travel',
    short: 'DOKO', // beside the logo and at the top of emails
    about: 'DOKO Tours & Travel. Small-group journeys, led by people from the places you visit.',
    email: 'info@dokotour.com',
    phone: '+972 53-591-9702',
    offices: '', // the footer's line; blank lists the offices' towns
    facebook: 'https://www.facebook.com/profile.php?id=100068786273945',
    hours: '',
    look: 'lemon', // the colours: lemon (& raspberry) or raspberry
    loader: true, // show the loading screen, once per visit
    loaderName: 'DOKO TOURS',
    whatsapp: '+972 53-591-9702', // with the country code
    contactBy: 'choose', // how requests are sent: choose (the visitor picks), email or whatsapp
  },
  seo: {
    title: 'DOKO Tours & Travel, Tel Aviv: tours, visas and flights',
    description:
      'Group and private tours in Israel, Europe and beyond, with help for visas, flights and hotels. DOKO Tours & Travel, Tel Aviv.',
    tour: '{place} tour: {title}', // the title of every tour page
    // Titles and descriptions of the other pages, in the words people search for. Blank = the page's own name and intro.
    pages: {
      tours: { title: 'Tours in Israel, Europe and beyond', description: 'Small-group and private tours in Israel, Europe and South Korea. See the dates, what is included and how to book with DOKO Tours & Travel in Tel Aviv.' },
      visa: { title: 'Visa help in Israel and abroad', description: 'Leaving Israel, or coming to visit? We check the visa rules for your trip, prepare the forms and papers, and follow your application until there is an answer.' },
      services: { title: 'Flights, hotels, car hire and insurance', description: 'Flights, hotels, car hire, visa help and travel insurance for your trip. Tell us what you need and we send options and prices. Nothing is booked until you say yes.' },
      about: { title: 'Our travel agency in Tel Aviv', description: 'DOKO Tours & Travel is a small travel company with offices in Israel, New Zealand and Nepal. We plan journeys for small groups, with guides who live where they lead.' },
      contact: { title: 'Contact us in Tel Aviv, Auckland and Nepal', description: 'Call, write or send a WhatsApp message to DOKO Tours & Travel. Our main office is in Tel Aviv, with offices in Auckland and Dhulabari.' },
      faq: { title: 'Questions about tours, booking and visas', description: 'How booking works, what the price includes, private trips, flights and visas: short answers to what travellers ask DOKO Tours & Travel most.' },
    },
    google: '', // the code from Google Search Console that proves the site is yours
    bing: '',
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
  // The visa checker. Answers show only once the admin has confirmed them; until then visitors are asked to write.
  // These are a starting list for the team to check, not advice.
  visa: {
    from: 'Israel',
    to: 'United Kingdom',
    countries: COUNTRIES.join('\n'), // one per line
    papers: 'Passport, valid well beyond your return date\nReturn or onward ticket\nWhere you will stay\nProof that you can pay for the trip',
    rules: [
      ...[
        ['United Kingdom', 'online'], ['Italy', 'none'], ['France', 'none'], ['Germany', 'none'], ['Spain', 'none'], ['Greece', 'none'], ['Switzerland', 'none'], ['Norway', 'none'], ['Iceland', 'none'],
        ['United States', 'online'], ['Canada', 'online'], ['India', 'visa'], ['Nepal', 'arrival'], ['Thailand', 'none'], ['Vietnam', 'visa'], ['Japan', 'none'],
      ].map(([to, kind]) => visaRule('Israel', to, kind)),
      ...[['United Kingdom', 'online'], ['France', 'online'], ['Germany', 'online'], ['United States', 'online'], ['India', 'visa']].map(([from, kind]) => visaRule(from, 'Israel', kind)),
    ],
  },
  // Photos in "Recent tours", in order. `when` is free text, such as "March 2027".
  recent: {
    photos: [
      { image: '1544735716-392fe2489ffa', alt: 'Prayer flags on a stupa beneath Himalayan peaks', place: 'Khumbu, Nepal', when: 'Sample photo', text: 'First light, before the trail wakes up.' },
      { image: '1569314516237-411aa03c2a44', alt: 'Cliffside houses of Positano facing the sea', place: 'Positano, Italy', when: 'Sample photo', text: 'Down from the Path of the Gods, in time for lunch.' },
      { image: '1682406187130-84561b4e0e78', alt: 'A green hillside of rice terraces and palm trees in Bali', place: 'Bali, Indonesia', when: 'Sample photo', text: 'A slow morning between the rice terraces.' },
      { image: '1574236170880-fbbca132d83d', alt: 'The Chureito Pagoda with Mount Fuji behind it', place: 'Fuji, Japan', when: 'Sample photo', text: 'Four hundred steps, and then this.' },
      { image: '1574545190393-e60e486e9d6a', alt: 'Footprints crossing orange sand dunes', place: 'Sahara, Morocco', when: 'Sample photo', text: 'The only footprints that morning were ours.' },
    ],
  },
  sections: {
    upcoming: {
      show: true,
      chapter: 'Upcoming tour',
      before: 'Next on ',
      accent: 'the road.',
      after: '',
      intro: 'A set date, a small group and everything arranged. Ask for a place and we will save you a seat.',
    },
    visa: {
      show: true,
      chapter: 'Visa services',
      before: 'The paperwork,\n',
      accent: 'taken care of.',
      after: '',
      intro: 'Tell us which passport you hold and where you are going. We will show what you need, and we can handle the rest.',
    },
    recent: {
      show: true,
      chapter: 'Recent tours',
      before: 'Just back ',
      accent: 'from here.',
      after: '',
      intro: 'A few frames from journeys that have just come home.',
      seconds: 5,
    },
    destinations: {
      chapter: 'Destinations',
      before: '{Count} places\n',
      accent: 'we love.',
      after: '',
      intro: 'From the snow of Mount Hermon to the old squares of Europe. Pick a place to see its tour.',
      seconds: 3,
    },
    atlas: {
      chapter: 'The Atlas',
      before: 'One long line\n',
      accent: 'around the world.',
      after: '',
      intro: 'Select a pin, or tab through them, to see what is waiting there. The bright line traces every route we run{route}.',
    },
    journeys: { chapter: 'Journeys', before: 'Tours, ', accent: 'written slowly.', after: '', seconds: 8, perPage: 6 },
    itinerary: { chapter: 'A detailed itinerary', pick: 'Show the plan for' },
    experiences: { show: false, chapter: 'Travel experiences', before: 'The parts that ', accent: 'aren’t', after: ' on the itinerary.' },
    testimonials: { chapter: 'Voices from the road', seconds: 5, photo: '1606312563142-6647e31eaf6b' },
    planner: { chapter: 'Trip planner', before: 'Sketch your journey. ', accent: 'We’ll draw the map.', after: '' },
    footer: { chapter: 'The next one', before: 'Where to ', accent: 'next?', after: '' },
  },
  prices: {
    ilsPerDollar: 0, // shekels for one dollar; 0 = only the prices that were typed are shown
  },
  booking: {
    depositNote: '',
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
    notFound: {
      title: 'This path has grown over.',
      intro: 'The page you were looking for has moved or no longer exists.',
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
        { country: 'Israel', city: 'Tel Aviv', name: 'Bigyan Nepal', phone: '+972 53-591-9702', address: 'Yesud ha-Ma’ala St 27, Tel Aviv', email: '', main: true },
        { country: 'New Zealand', city: 'Auckland', name: 'Anuradha Nepal', phone: '+64 29 0247 2617', address: '6/9 Mountain Road, Mount Wellington, Auckland 1072', email: '', main: false },
        { country: 'Nepal', city: 'Dhulabari', name: '', phone: '+977 981-4017149', address: 'Mechinagar-10, Dhulabari', email: '', main: false },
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
    visa: {
      title: 'Visas, without the worry.',
      intro: 'Whether you are leaving Israel, coming to visit, or going somewhere else entirely, we look after the forms, the papers and the appointments.',
      stepsTitle: 'How it works',
      steps: [
        { title: 'Tell us your plan', text: 'Your passport, where you are going, when, and why.' },
        { title: 'We confirm the rules', text: 'We check what applies on your dates and send you one clear list.' },
        { title: 'We prepare the papers', text: 'You send us copies. We fill in the forms and check every page.' },
        { title: 'You travel', text: 'We follow the application and tell you as soon as there is an answer.' },
      ],
      formTitle: 'Ask us to handle it.',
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
  // What visitors can choose from. New ones may be added; tours are tagged with the ids.
  lists: {
    landscapes: [
      { id: 'mountains', label: 'Mountains' },
      { id: 'coast', label: 'Coastlines' },
      { id: 'desert', label: 'Deserts' },
      { id: 'islands', label: 'Islands' },
      { id: 'culture', label: 'Old cities' },
      { id: 'arctic', label: 'High north & south' },
    ],
    activities: [
      { id: 'trekking', label: 'Trekking' },
      { id: 'culture', label: 'Culture' },
      { id: 'wildlife', label: 'Wildlife' },
      { id: 'food', label: 'Food' },
      { id: 'beach', label: 'Beach' },
      { id: 'wellness', label: 'Wellness' },
      { id: 'adventure', label: 'Adventure' },
      { id: 'family', label: 'Family' },
    ],
    // Reasons for travel in the visa checker
    purposes: [
      { id: 'holiday', label: 'Holiday' },
      { id: 'family', label: 'Visiting family' },
      { id: 'business', label: 'Business' },
    ],
  },
  // Questions on each enquiry form. Which ones exist, and which are required, is in options.js.
  forms: {
    flights: { from: 'Flying from', to: 'Flying to', start: 'Departure date', end: 'Return date', travellers: 'Travellers' },
    hotels: { to: 'Town or city', start: 'Check-in', end: 'Check-out', travellers: 'Guests' },
    car: { from: 'Pick-up place', to: 'Drop-off place', start: 'Pick-up date', end: 'Return date' },
    visa: { from: 'Passport country', to: 'Travelling to', purpose: 'Reason for travel', start: 'Travel date', travellers: 'Travellers' },
    insurance: { to: 'Travelling to', start: 'Leaving', end: 'Returning', travellers: 'Travellers' },
  },
  // Emails to visitors. {name}, {place} and {ref} are filled in.
  emails: {
    trip: {
      subject: 'Your {place} journey request ({ref})',
      text: 'We’ve received your request. A trip designer who has walked {place} will reply within one working day with a first draft of your itinerary.',
      note: 'The estimate is a guide only and will be confirmed in your itinerary. Reply to this email if anything needs changing.',
    },
    enquiry: {
      subject: 'We have your enquiry ({ref})',
      text: 'We have your enquiry and will reply soon. Nothing has been booked or charged.',
      note: 'Reply to this email if anything needs changing.',
    },
    reset: {
      subject: 'Reset your DOKO password',
      text: 'Someone asked to reset the password for your DOKO account. If it was you, use the button below. The link works for one hour.',
      button: 'Choose a new password',
      note: 'If you didn’t ask for this, you can ignore this email. Your password won’t change.',
    },
  },
  // Small fixed wording. The admin builds one field per line here, so adding a line adds its field.
  words: {
    menu: {
      upcoming: 'Upcoming tours', destinations: 'Destinations', tours: 'Tours', atlas: 'Atlas', experiences: 'Experiences', stories: 'Stories', visa: 'Visas', services: 'Services', contact: 'Contact', plan: 'Plan a trip',
      journeys: 'Journeys', signIn: 'Sign in', myTrips: 'My trips', about: 'About us', faq: 'FAQ', allTours: 'All tours', terms: 'Terms', privacy: 'Privacy', staff: 'Staff sign-in',
      tagline: 'TOURS & TRAVEL', photoCredits: 'Photo credits',
    },
    buttons: {
      explore: 'Start exploring', seeJourney: 'See the journey', fullDetails: 'Full journey details', seeAll: 'See all {count} tours', allTours: 'See all tours', planJourney: 'Plan this journey', talk: 'Talk to a designer',
      next: 'Continue', back: 'Back', request: 'Request my itinerary', another: 'Plan another journey', sendEnquiry: 'Send enquiry', sendAnother: 'Send another', subscribe: 'Subscribe', clear: 'Clear filters', ask: 'Ask us', home: 'Go to the home page',
    },
    tours: {
      day: 'day', days: 'days', from: 'from', askPrice: 'Ask us for the price', all: 'All', short: 'Under 10 days', long: '10+ days', easy: 'Gentle pace', everything: 'Everything', country: 'Country', allCountries: 'All countries', sort: 'Sort by',
      byName: 'Place, A to Z', byPrice: 'Lowest price', byShort: 'Shortest first', byLong: 'Longest first', none: 'Nothing matches yet.', noneText: 'Clear the filters, or tell us what you have in mind and we will plan it with you.',
    },
    tourPage: {
      duration: 'Duration', level: 'Level', group: 'Group', from: 'From', price: 'Price', stop: 'Stop', journey: 'The journey', dayByDay: 'Day by day', itinerary: 'Itinerary', day: 'Day',
      note: 'Every day can be adjusted. We change plans for the weather, for your energy, and sometimes because a festival has started in the next village.',
      included: 'What’s included', departures: 'Choose a departure', soldOut: 'Sold out', fewLeft: 'Few places left', available: 'Places available', next: 'Next journey', browse: 'Other destinations', previousPlace: 'Previous destination', nextPlace: 'Next destination',
    },
    upcoming: {
      when: 'Date', meeting: 'Meeting point', price: 'Price', perPerson: '{price} per person', seats: 'Places',
      included: 'What’s included', bring: 'What to bring', book: 'Ask for a place', others: 'Also coming up',
      message: 'I would like to join {title} on {date}. Number of people:',
    },
    planner: {
      step1: 'Landscape', step2: 'Timing', step3: 'Travellers', step4: 'Details', ask1: 'What calls to you?', ask2: 'When, and for how long?', ask3: 'Who is coming along?', ask4: 'Where can we reach you?',
      many: 'Choose as many as you like.', places: 'Or choose a destination', recommended: 'Recommended', morePlaces: 'Show all {count} destinations', fewerPlaces: 'Show fewer', month: 'Month of travel', length: 'Length of journey', yourDate: 'Your departure', otherDates: 'Choose another time instead', travellers: 'Travellers', pace: 'Pace', comfort: 'Comfort',
      name: 'Full name', email: 'Email', notes: 'Anything we should know?', notesHint: 'A birthday on the trail, dietary needs, a dream you’ve had since childhood…',
      best: 'Best match', chosen: 'Your journey', when: 'When', duration: 'Length', perPerson: 'Estimated, per person', total: 'Total', also: 'Also worth a look:',
      received: 'Request received', thanks: 'Thank you, {name}.', reply: 'A trip designer who has walked {place} will email you within one working day with a first draft.', confirmation: 'We’ve emailed you a confirmation.', reference: 'Your reference: {ref}',
    },
    stories: {
      share: 'Share your story', title: 'Tell us how it was.', intro: 'A few sentences are plenty. We read every story before it appears here.', trip: 'Your trip', tripHint: 'For example: Khumbu, April', story: 'Your story',
      emailNote: 'Only we see this.', send: 'Send my story', thanks: 'Thank you for telling us.', soon: 'We will read it, and it will appear here once we have.', close: 'Close',
    },
    visa: {
      passport: 'Which passport do you have?', to: 'Where are you going?', purpose: 'What is the trip for?', other: 'Another country: write it yourself', write: 'Write the country', use: 'Use “{country}”', often: 'Often asked',
      none: 'No visa needed', online: 'Online permit needed', arrival: 'Visa on arrival', visa: 'Visa needed', ask: 'Let us check this one.',
      askText: 'The answer depends on your dates and your case. Send us your plan and we will confirm exactly what you need.',
      stay: 'Stay', time: 'Usual time', fee: 'Our fee', papers: 'Papers to prepare', common: 'Papers most trips need', checked: 'Checked {date}',
      note: 'Rules change without notice. We confirm them again before you apply.', handle: 'Ask us to handle it', more: 'How our visa service works',
    },
    whatsapp: {
      how: 'How would you like to send it?', email: 'Email', whatsapp: 'WhatsApp', hello: 'Hello, this is {name}. My reference is {ref}.',
      last: 'Your request is saved. One last step: send it to us on WhatsApp, and we will answer you there.', open: 'Send on WhatsApp', chat: 'Chat on WhatsApp',
    },
    enquiry: {
      need: 'What do you need?', general: 'General question', phone: 'Phone', message: 'Your message', thanks: 'Thank you. We have it.', soon: 'We will write back soon. Nothing has been booked or charged.',
      privacy: 'We use your details only to answer you.', contactForm: 'Send us a message', offices: 'Our offices', mainOffice: 'Main office', facebook: 'Follow us on Facebook', hours: 'Opening hours', wondering: 'Still wondering?', write: 'Write to us',
    },
    account: {
      loginOver: 'Welcome back', login: 'Sign in', signupOver: 'Join DOKO', newHere: 'New to DOKO?', signup: 'Create your account', forgotOver: 'It happens', forgot: 'Reset your password', resetOver: 'Almost there', reset: 'Choose a new password',
      pwNeeds: 'Your password needs:', pwLength: 'At least 8 characters', pwNumber: 'A number', pwCapital: 'A capital letter', pwSymbol: 'A symbol, such as ! ? # or @',
      photoLine: 'Save the places that call to you.', photoAccent: 'We’ll keep the map.', hello: 'Hello,', saved: 'Saved journeys', noneSaved: 'Nothing saved yet. Tap the heart on any journey to keep it here.', requests: 'Trip requests', noRequests: 'No requests yet. Requests you send while signed in appear here.',
      received: 'Received. A designer will reply within one working day.', sent: 'Your first itinerary has been emailed to you.', booked: 'Booked. See you on the trail.', closed: 'Closed.',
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
