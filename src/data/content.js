import { moreJourneys } from './more-journeys.js'

// All photography: Unsplash (credited in the footer). `auto=format` serves WebP/AVIF.
// An image is an Unsplash photo id, an uploaded file (/uploads/...) or a full https URL.
const isUnsplashId = (id) => typeof id === 'string' && /^[\w-]{6,80}$/.test(id)

export const img = (id, w = 1600, h) => {
  if (!id) return ''
  if (!isUnsplashId(id)) return id
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=72`
}

export const srcSet = (id, widths = [640, 1080, 1600, 2200]) =>
  isUnsplashId(id) ? widths.map((w) => `${img(id, w)} ${w}w`).join(', ') : undefined

// Hero text and films are edited in the admin panel (Site content); defaults live in site.js.

const launchJourneys = [
  {
    slug: 'khumbu',
    region: 'Nepal',
    place: 'Himalaya',
    title: 'In the Shadow of Ama Dablam',
    kicker: 'A Sherpa-led trek through the Khumbu',
    coords: [86.86, 27.86],
    landscape: ['mountains', 'culture'],
    days: 14,
    level: 'Challenging',
    group: '4 to 10',
    price: 4280,
    rate: 300,
    months: ['Mar', 'Apr', 'May', 'Oct', 'Nov'],
    image: '1454496522488-7a8e488e8606',
    alt: 'The snow-covered peak of Ama Dablam rising above the Khumbu valley in Nepal',
    gallery: ['1544735716-392fe2489ffa', '1454496522488-7a8e488e8606'],
    credit: 'Rohit Tandon',
    summary:
      'Fourteen days on foot through the Khumbu: monasteries, suspension bridges and teahouse evenings, with Ama Dablam on the horizon most mornings. The pace is unhurried and acclimatisation comes first.',
    itinerary: [
      { day: '01', title: 'Kathmandu, arrival', text: 'Met at the airport and driven to a courtyard hotel in Patan. An evening walk through Durbar Square as the butter lamps are lit.', image: '1544735716-392fe2489ffa' },
      { day: '02 – 03', title: 'Fly to Lukla, trek to Phakding', text: 'A dawn mountain flight to Lukla, then an easy walk along the Dudh Kosi to your first teahouse.', image: '1454496522488-7a8e488e8606' },
      { day: '04 – 05', title: 'Namche Bazaar', text: 'You cross the Hillary Bridge and climb to the Sherpa capital, then spend a full day acclimatising, with Everest in view from the Syangboche ridge.', image: '1544735716-392fe2489ffa' },
      { day: '06 – 08', title: 'Tengboche & Pangboche', text: 'Morning puja at Tengboche Monastery. You stay with a family whose grandfather guided the 1953 expeditions.', image: '1454496522488-7a8e488e8606' },
      { day: '09 – 11', title: 'Ama Dablam Base Camp', text: 'The high point of the trek: a day hike to 4,600 m beneath the mountain\u2019s south-west ridge, then a slow descent through rhododendron forest.', image: '1544735716-392fe2489ffa' },
      { day: '12 – 14', title: 'Return to Kathmandu', text: 'Back down to Lukla and a flight to the valley. A farewell dinner of Newari dishes, then home.', image: '1454496522488-7a8e488e8606' },
    ],
    includes: ['Sherpa lead guide & porters', 'All teahouse lodging', 'Domestic flights', 'Park & TIMS permits', 'Daily breakfast & dinner', 'Satellite safety device'],
  },
  {
    slug: 'patagonia',
    region: 'Chile',
    place: 'Patagonia',
    title: 'The W & the Wind',
    kicker: 'Granite towers and glacial lakes',
    coords: [-73.0, -50.95],
    landscape: ['mountains', 'arctic'],
    days: 10,
    level: 'Moderate',
    group: '4 to 12',
    price: 5150,
    rate: 470,
    months: ['Nov', 'Dec', 'Jan', 'Feb', 'Mar'],
    image: '1546569397-ab326af881f5',
    alt: 'A hiker standing on a rock above a glacial lake in Torres del Paine',
    gallery: ['1648953490889-7de7775ee105', '1546569397-ab326af881f5'],
    credit: 'Samuel Chenard',
    summary:
      'The W circuit of Torres del Paine, walked in the quiet direction. You sleep in eco-domes and refugios and have a full day for the Towers at sunrise.',
    itinerary: [
      { day: '01 – 02', title: 'Punta Arenas to Puerto Natales', text: 'A drive along the Strait of Magellan and a first night by the fjord.', image: '1648953490889-7de7775ee105' },
      { day: '03 – 04', title: 'Grey Glacier', text: 'You cross Lago Pehoé by boat, then walk to the blue face of Grey Glacier. Ice-kayaking is optional.', image: '1546569397-ab326af881f5' },
      { day: '05 – 06', title: 'French Valley', text: 'A day in the natural amphitheatre between the Cuernos and Paine Grande. The hanging glaciers calve often enough that you will hear them.', image: '1648953490889-7de7775ee105' },
      { day: '07 – 08', title: 'Base of the Towers', text: 'A head-torch start to reach the mirador as first light turns the granite rose-gold.', image: '1546569397-ab326af881f5' },
      { day: '09 – 10', title: 'Estancia & farewell', text: 'Lamb asado on a working estancia, then the transfer back south.', image: '1648953490889-7de7775ee105' },
    ],
    includes: ['Bilingual mountain guide', 'Refugio & eco-dome nights', 'Park entrance', 'All meals on trail', 'Boat crossings', 'Airport transfers'],
  },
  {
    slug: 'iceland',
    region: 'Iceland',
    place: 'Iceland',
    title: 'Fire, Ice & Long Light',
    kicker: 'Waterfalls, black sand and midnight sun',
    coords: [-19.0, 64.6],
    landscape: ['arctic', 'coast'],
    days: 8,
    level: 'Easy to moderate',
    group: '2 to 8',
    price: 3890,
    rate: 470,
    months: ['Jun', 'Jul', 'Aug', 'Sep'],
    image: '1513883524931-aaab83bcb19b',
    alt: 'Aerial view of a waterfall falling through a snow-streaked Icelandic canyon',
    gallery: ['1445108771252-d1cc31a02a3c', '1513883524931-aaab83bcb19b'],
    credit: 'Robert Bye',
    summary:
      'A super-jeep loop of the south coast and the edge of the highlands. You stop at more waterfalls than you can count and soak in a geothermal river.',
    itinerary: [
      { day: '01 – 02', title: 'Reykjavík & the Reykjanes', text: 'Lava fields and a seaside geothermal pool on the evening you arrive.', image: '1445108771252-d1cc31a02a3c' },
      { day: '03 – 04', title: 'The south coast', text: 'Seljalandsfoss, Skógafoss and the basalt stacks of Reynisfjara.', image: '1513883524931-aaab83bcb19b' },
      { day: '05 – 06', title: 'Into the highlands', text: 'Rhyolite mountains at Landmannalaugar and a soak in the hot river.', image: '1445108771252-d1cc31a02a3c' },
      { day: '07 – 08', title: 'Glacier lagoon', text: 'Icebergs at Jökulsárlón, then a last dinner of langoustine at Höfn.', image: '1513883524931-aaab83bcb19b' },
    ],
    includes: ['Private super-jeep & driver-guide', 'Boutique guesthouses', 'Glacier walk equipment', 'Breakfasts & 4 dinners', 'Hot spring entries'],
  },
  {
    slug: 'kyoto',
    region: 'Japan',
    place: 'Kyoto',
    title: 'Kyoto, Slow Season',
    kicker: 'Temples, tea and the turning maples',
    coords: [135.77, 35.01],
    landscape: ['culture'],
    days: 11,
    level: 'Easy',
    group: '2 to 8',
    price: 6200,
    rate: 560,
    months: ['Mar', 'Apr', 'Oct', 'Nov', 'Dec'],
    image: '1558870832-c8db4b5b47d1',
    alt: 'A vermilion temple pagoda reflected in a quiet pond in Kyoto',
    gallery: ['1574236170880-fbbca132d83d', '1558870832-c8db4b5b47d1'],
    credit: 'David Emrich',
    summary:
      'Ryokan nights and early temple gates, before the crowds arrive. You go on to a mountain monastery at Kōya-san and finish below Fuji.',
    itinerary: [
      { day: '01 – 03', title: 'Higashiyama at dawn', text: 'You walk the lanes before 7 am, take tea with a fourth-generation master and eat a kaiseki dinner in Gion.', image: '1558870832-c8db4b5b47d1' },
      { day: '04 – 05', title: 'Arashiyama & Ōhara', text: 'Bamboo groves, moss gardens and a quiet village temple to the north.', image: '1574236170880-fbbca132d83d' },
      { day: '06 – 07', title: 'Kōya-san', text: 'You sleep in a temple lodging and wake for the monks\u2019 fire ceremony.', image: '1558870832-c8db4b5b47d1' },
      { day: '08 – 11', title: 'Fuji Five Lakes', text: 'An onsen ryokan with views of Fuji, then the Chureito Pagoda at first light.', image: '1574236170880-fbbca132d83d' },
    ],
    includes: ['Cultural guide throughout', 'Ryokan & temple stays', '7-day rail pass', 'Tea ceremony & kaiseki', 'Luggage forwarding'],
  },
  {
    slug: 'sahara',
    region: 'Morocco',
    place: 'Sahara',
    title: 'Atlas to Erg Chebbi',
    kicker: 'Kasbahs, dunes and the Milky Way',
    coords: [-4.0, 31.1],
    landscape: ['desert', 'culture'],
    days: 9,
    level: 'Easy',
    group: '2 to 12',
    price: 3450,
    rate: 380,
    months: ['Oct', 'Nov', 'Feb', 'Mar', 'Apr'],
    image: '1629659343117-237c364e69ed',
    alt: 'Wind-sculpted orange dunes of the Sahara under a clear blue sky',
    gallery: ['1574545190393-e60e486e9d6a', '1629659343117-237c364e69ed'],
    credit: 'Linus Mimietz',
    summary:
      'From the souks of Marrakech over the High Atlas to a camp in the dunes. There are no generators at camp, so the night sky is as dark as it gets.',
    itinerary: [
      { day: '01 – 02', title: 'Marrakech medina', text: 'A riad with a rooftop terrace, and a spice-route walk with a local historian.', image: '1574545190393-e60e486e9d6a' },
      { day: '03 – 04', title: 'Over the High Atlas', text: 'The Tizi n\u2019Tichka pass and the ksar of Aït Benhaddou at golden hour.', image: '1629659343117-237c364e69ed' },
      { day: '05 – 07', title: 'Erg Chebbi', text: 'Camel-back into the dunes, two nights at a silent camp and Gnawa music by the fire.', image: '1574545190393-e60e486e9d6a' },
      { day: '08 – 09', title: 'Fès', text: 'The tanneries and the madrasas of the world\u2019s largest car-free city.', image: '1629659343117-237c364e69ed' },
    ],
    includes: ['Berber guide & driver', 'Riads & desert camp', 'Camel trek', 'Most meals', 'Historian-led walks'],
  },
  {
    slug: 'lofoten',
    region: 'Norway',
    place: 'Lofoten',
    title: 'Arctic Islands by Sea',
    kicker: 'Fishing villages above the Arctic Circle',
    coords: [13.6, 68.15],
    landscape: ['arctic', 'coast', 'islands'],
    days: 7,
    level: 'Moderate',
    group: '4 to 10',
    price: 4600,
    rate: 650,
    months: ['Jun', 'Jul', 'Aug', 'Feb', 'Mar'],
    image: '1656675927297-e57c7b551075',
    alt: 'Jagged Lofoten peaks rising over calm Arctic water',
    gallery: ['1695982206181-29d89d32db45', '1656675927297-e57c7b551075'],
    credit: 'Fabian Jung',
    summary:
      'Island-hopping by sea kayak and on foot. You sleep in restored rorbu cabins over the water, with midnight sun in summer and aurora in late winter.',
    itinerary: [
      { day: '01 – 02', title: 'Svolvær & Henningsvær', text: 'A harbour arrival and a first paddle between the drying racks.', image: '1695982206181-29d89d32db45' },
      { day: '03 – 04', title: 'Reinebringen ridge', text: 'A steep climb to the most famous view in the north.', image: '1656675927297-e57c7b551075' },
      { day: '05 – 07', title: 'Kayak to Kvalvika', text: 'A wild beach reached only by water or the high pass. You camp one night.', image: '1695982206181-29d89d32db45' },
    ],
    includes: ['Kayak guide & equipment', 'Rorbu cabins', 'All transport', 'Breakfasts & 3 dinners', 'Wild camping kit'],
  },
  {
    slug: 'bali',
    region: 'Indonesia',
    place: 'Bali',
    title: 'Terraces & Tides',
    kicker: 'Rice paddies, volcano dawns, quiet reefs',
    coords: [115.19, -8.41],
    landscape: ['islands', 'coast', 'culture'],
    days: 10,
    level: 'Easy',
    group: '2 to 10',
    price: 2980,
    rate: 300,
    months: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'],
    image: '1559628233-eb1b1a45564b',
    alt: 'Aerial view of emerald rice terraces carved into a Bali valley',
    gallery: ['1682406187130-84561b4e0e78', '1559628233-eb1b1a45564b'],
    credit: 'Silas Baisch',
    summary:
      'The Bali of the interior: subak water temples, a sunrise climb of Batur and a final week of snorkelling off Nusa Penida.',
    itinerary: [
      { day: '01 – 03', title: 'Sidemen valley', text: 'Weaving villages and a walk through the rice terraces with a farmer.', image: '1682406187130-84561b4e0e78' },
      { day: '04 – 05', title: 'Mount Batur at dawn', text: 'A 2 am start to watch the sun rise over the caldera, then a soak in hot springs.', image: '1559628233-eb1b1a45564b' },
      { day: '06 – 10', title: 'Nusa Penida', text: 'Manta-ray snorkelling, then cliff-top villas and slow afternoons.', image: '1682406187130-84561b4e0e78' },
    ],
    includes: ['Local guides', 'Boutique villas', 'Snorkel boat days', 'Breakfasts & 5 dinners', 'Temple offerings'],
  },
  {
    slug: 'namibia',
    region: 'Namibia',
    place: 'Namib Desert',
    title: 'Red Dunes Overland',
    kicker: 'The oldest desert on Earth',
    coords: [15.3, -24.7],
    landscape: ['desert', 'coast'],
    days: 12,
    level: 'Easy to moderate',
    group: '4 to 8',
    price: 5700,
    rate: 475,
    months: ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
    image: '1667255592846-b7517bb01047',
    alt: 'An empty road leading toward red Namib dunes at sunrise',
    gallery: ['1593347039440-9181d96772cb', '1667255592846-b7517bb01047'],
    credit: 'Joshua Kettle',
    summary:
      'An overland journey from Sossusvlei to the Skeleton Coast. You stay in fly-camps under some of the darkest skies anywhere.',
    itinerary: [
      { day: '01 – 03', title: 'Sossusvlei', text: 'Climb Big Daddy at sunrise, then walk the white clay of Deadvlei.', image: '1667255592846-b7517bb01047' },
      { day: '04 – 06', title: 'Swakopmund & the coast', text: 'Fog-bound dunes meet the Atlantic, and you kayak with Cape fur seals.', image: '1593347039440-9181d96772cb' },
      { day: '07 – 12', title: 'Damaraland', text: 'Desert-adapted elephants, ancient rock art and a final night under canvas.', image: '1667255592846-b7517bb01047' },
    ],
    includes: ['Expedition vehicle & guide', 'Lodges & fly-camps', 'Game drives', 'All meals', 'Park fees'],
  },
  {
    slug: 'amalfi',
    region: 'Italy',
    place: 'Amalfi Coast',
    title: 'The Path of the Gods',
    kicker: 'Lemon groves and cliff-top trails',
    coords: [14.6, 40.63],
    landscape: ['coast', 'culture'],
    days: 7,
    level: 'Moderate',
    group: '2 to 10',
    price: 4100,
    rate: 585,
    months: ['Apr', 'May', 'Jun', 'Sep', 'Oct'],
    image: '1561956021-947f09ae0101',
    alt: 'Pastel houses stacked on the cliffs of Positano above the sea',
    gallery: ['1569314516237-411aa03c2a44', '1561956021-947f09ae0101'],
    credit: 'Jordan Steranka',
    summary:
      'Old mule tracks from Agerola to Positano. You spend afternoons in lemon groves and travel between towns by boat.',
    itinerary: [
      { day: '01 – 02', title: 'Sorrento & Capri', text: 'A boat to the Blue Grotto before the crowds, then dinner over the harbour.', image: '1569314516237-411aa03c2a44' },
      { day: '03 – 04', title: 'Sentiero degli Dei', text: 'The Path of the Gods, 500 m above the sea, ending in Positano.', image: '1561956021-947f09ae0101' },
      { day: '05 – 07', title: 'Ravello & Amalfi', text: 'The gardens of Villa Cimbrone and a limoncello class in a terraced grove.', image: '1569314516237-411aa03c2a44' },
    ],
    includes: ['Walking guide', 'Boutique hotels', 'Boat transfers', 'Breakfasts & 3 dinners', 'Cooking class'],
  },
]

// What people do on each launch journey (the newer ones carry their own list).
export const launchActivities = {
  khumbu: ['trekking', 'culture'],
  patagonia: ['trekking', 'adventure'],
  iceland: ['adventure', 'wellness'],
  kyoto: ['culture', 'food', 'wellness'],
  sahara: ['culture', 'adventure', 'family'],
  lofoten: ['adventure', 'trekking'],
  bali: ['beach', 'culture', 'wellness'],
  namibia: ['wildlife', 'adventure'],
  amalfi: ['trekking', 'food', 'beach'],
}

export const journeys = [...launchJourneys.map((j) => ({ ...j, activities: launchActivities[j.slug] || [] })), ...moreJourneys]

// Filters on the Tours page.
export const activities = [
  { id: 'trekking', label: 'Trekking' },
  { id: 'culture', label: 'Culture' },
  { id: 'wildlife', label: 'Wildlife' },
  { id: 'food', label: 'Food' },
  { id: 'beach', label: 'Beach' },
  { id: 'wellness', label: 'Wellness' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'family', label: 'Family' },
]

// Enquiry form: which questions each service asks. The server validates with the same list.
// Service names and descriptions are editable (Site content), the ids are fixed.
export const enquiryFields = {
  flights: { from: 'Flying from', to: 'Flying to', start: 'Departure date', end: 'Return date', travellers: 'Travellers', required: ['from', 'to', 'start'] },
  hotels: { to: 'Town or city', start: 'Check-in', end: 'Check-out', travellers: 'Guests', required: ['to', 'start', 'end'] },
  car: { from: 'Pick-up place', to: 'Drop-off place', start: 'Pick-up date', end: 'Return date', required: ['from', 'start', 'end'] },
  visa: { from: 'Passport country', to: 'Travelling to', start: 'Travel date', travellers: 'Travellers', required: ['from', 'to'] },
  insurance: { to: 'Travelling to', start: 'Leaving', end: 'Returning', travellers: 'Travellers', required: ['to', 'start', 'end'] },
  general: { required: ['message'] },
}

export const chapters = [
  { id: 'top', label: 'Departure' },
  { id: 'destinations', label: 'Destinations' },
  { id: 'atlas', label: 'The Atlas' },
  { id: 'journeys', label: 'Journeys' },
  { id: 'itinerary', label: 'Itinerary' },
  { id: 'experiences', label: 'Experiences' },
  { id: 'voices', label: 'Voices' },
  { id: 'planner', label: 'Plan' },
]

export const experiences = [
  { n: '01', title: 'Sleep where the road ends', text: 'Teahouses, rorbu cabins, desert fly-camps. We pick places that belong to the landscape around them.', image: '1574545190393-e60e486e9d6a', alt: 'Footprints crossing orange sand dunes' },
  { n: '02', title: 'Walk with those who were born there', text: 'Every guide is from the region they lead in, and they are paid well above the local standard.', image: '1544735716-392fe2489ffa', alt: 'A Buddhist stupa with prayer flags beneath Himalayan peaks' },
  { n: '03', title: 'Arrive slowly, leave lightly', text: 'Groups of 12 at most. We offset carbon at double the calculated rate and run one restoration project on every route.', image: '1682406187130-84561b4e0e78', alt: 'A green hillside of rice terraces and palm trees in Bali' },
  { n: '04', title: 'The hour no one else is awake', text: 'We plan days around first and last light, so you see the places you came for before the tour buses do.', image: '1574236170880-fbbca132d83d', alt: 'The Chureito Pagoda with Mount Fuji behind it' },
]

export const testimonials = [
  { quote: 'Ama Dablam turned pink at 5 am and our guide just made tea and let us watch. Nothing was rushed or staged, and that is what I remember most.', name: 'Clara M.', trip: 'Khumbu, April', initials: 'CM' },
  { quote: 'I have travelled for thirty years and nobody has looked after me as well. In Patagonia the itinerary changed twice for the weather, and both times it got better.', name: 'Rahul & Anaya S.', trip: 'Patagonia, January', initials: 'RS' },
  { quote: 'Two nights in the dunes with no generator. Our daughter counted shooting stars until she fell asleep. We\u2019re already planning Namibia.', name: 'The Okafor family', trip: 'Morocco, November', initials: 'OF' },
]

export const landscapes = [
  { id: 'mountains', label: 'Mountains' },
  { id: 'coast', label: 'Coastlines' },
  { id: 'desert', label: 'Deserts' },
  { id: 'islands', label: 'Islands' },
  { id: 'culture', label: 'Old cities' },
  { id: 'arctic', label: 'High north & south' },
]

export const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const credits = [
  'Rohit Tandon', 'Sebastian Pena Lambarri', 'Samuel Chenard', 'Daniel Arroyo', 'Robert Bye', 'Cosmic Timetraveler',
  'David Emrich', 'Svetlana Gumerova', 'Linus Mimietz', 'Il Vagabiondo', 'Jordan Steranka', 'Alessio Bachetti',
  'Silas Baisch', 'Anna Garden', 'David Becker', 'Fabian Jung', 'Grant Durr', 'Joshua Kettle', 'Sasha / Make Stories Studio',
  // second photos of the newer journeys
  'Sylwia Bartyzel', 'NepTrek', 'Long Nguyen', 'Mayur Sable', 'Nature Photographer', 'digitalarbyter', 'Mario La Pergola',
  'Ugyen Tenzin', 'Matt Dany', 'Sandro Scalco', 'The DK Photography',
]
