// The tours DOKO sells, taken from its Facebook page in December 2026. The server adds them once, first in the list;
// after that they are edited in the admin. What the page does not say (a price, a length) stays empty here.
const tour = ({ photos, ...j }) => ({
  onHome: true, days: null, level: '', group: '', price: null, priceIls: null, priceText: '', rate: null, includes: [], departures: [],
  image: photos[0], gallery: photos.length > 1 ? [photos[1], photos[0]] : photos, ...j,
})
const stop = (title, text, image, day = '') => ({ day, title, text, image })

const SNOW = '1610127685758-002974138232'
const EILAT = ['1637706736715-d6933d2d34dd', '1588784695369-d5412c1bdd18', '1620651225164-1d501d121c71', '1637323519144-63530a089413']
const [BIG_BEN, EDINBURGH] = ['1520986606214-8b456906c813', '1535448033526-c0e85c9e6968']
const [GRAND_PLACE, NYHAVN, HAMBURG, BUDAPEST, BRUSSELS] = ['1665395668989-bd51eeaf0d05', '1520430825812-775990ecfb13', '1473615695634-d284ec918736', '1555958493-1380d49ac1ef', '1640082937167-ea3206ec4524']
const [PARIS, AMSTERDAM, COLOGNE, ROME, HALLSTATT] = ['1502602898657-3e91760cbb34', '1534351590666-13e3e96b5017', '1562400236-e0bd593eabba', '1552832230-c0197dd311b5', '1597086831879-756db15e81d3']
const [PALACE, PAVILION] = ['1734828813095-29918ed39c8d', '1734828813197-4abd7bb01995']

const inIsrael = [
  tour({
    slug: 'mount-hermon', region: 'Israel', place: 'Mount Hermon', title: 'Brunch in the Snow', kicker: 'A cable car, a white slope and a long brunch',
    coords: [35.77, 33.31], landscape: ['mountains'], activities: ['adventure', 'food', 'family'], months: ['Jan'],
    days: 1, priceIls: 350, departures: [{ date: '2027-01-16', status: 'open' }],
    photos: [SNOW], alt: 'A smooth snow-covered slope under a deep blue sky', credit: 'Marishka Tsiklauri',
    summary: 'A winter day on the highest mountain in Israel. We travel up by bus, take the cable car and have brunch together at the top.',
    itinerary: [
      stop('North by bus', 'We travel together in a comfortable bus.', SNOW),
      stop('Up in the cable car', 'Entry and the cable car are both in the price.', SNOW),
      stop('Brunch at the top', 'A good brunch with the snow all around, and time to enjoy it.', SNOW),
    ],
    includes: ['Comfortable bus', 'Brunch', 'Entry tickets', 'Cable car'],
  }),
  tour({
    slug: 'eilat', region: 'Israel', place: 'Eilat', title: 'Red Rock, Clear Water', kicker: 'Two days between the canyon and the coral',
    coords: [34.95, 29.56], landscape: ['desert', 'coast'], activities: ['beach', 'adventure', 'wildlife', 'family'], months: ['Nov'],
    days: 2, photos: EILAT, alt: 'The palms and clear shallow water of a beach in Eilat', credit: 'Yoad Shejtman',
    summary: 'Two days in the south with a night in a hotel or villa: a walk in the Red Canyon, two hours on a glass boat, and the aquarium.',
    itinerary: [
      stop('The Red Canyon', 'A walk between walls of red rock.', EILAT[3]),
      stop('Two hours on a glass boat', 'The Red Sea and its reef, seen through the floor of the boat.', EILAT[1]),
      stop('The aquarium', 'Sharks, rays and coral, up close.', EILAT[2]),
    ],
    includes: ['Hotel or villa', 'Lunch and dinner', 'Two-hour glass boat ride', 'Aquarium visit, without food', 'Red Canyon'],
  }),
]

const abroad = [
  tour({
    slug: 'london-scotland', region: 'United Kingdom', place: 'London & Scotland', title: 'Big Ben to the Castle Rock', kicker: 'City streets, then castles and hills',
    coords: [-3.2, 55.95], landscape: ['culture', 'mountains'], activities: ['culture', 'family'], months: ['Mar'],
    days: 7, departures: [{ date: '2027-03-20', status: 'open' }],
    photos: [BIG_BEN, EDINBURGH], alt: 'Big Ben with a red double-decker bus going past', credit: 'Lucas Davies',
    summary: 'A week in the United Kingdom, from the famous streets of London to the historic castles and wide landscapes of Scotland.',
    itinerary: [
      stop('London', 'The landmarks everyone knows, and the streets between them.', BIG_BEN),
      stop('Scotland', 'Historic castles, and the hills and lochs around them.', EDINBURGH),
    ],
  }),
  tour({
    slug: 'europe-christmas', region: 'Europe', place: 'Christmas in Europe', title: 'Four Cities, One Christmas', kicker: 'Markets, lights and winter evenings',
    coords: [12.57, 55.68], landscape: ['culture'], activities: ['culture', 'food', 'family'], months: ['Dec'],
    days: 10, photos: [GRAND_PLACE, NYHAVN], alt: 'A tall Christmas tree beside the town hall on the Grand Place in Brussels', credit: 'Andréa Villiers',
    summary: 'Ten days through Denmark, Germany, Hungary and Belgium when the Christmas markets are open and the old squares are lit.',
    itinerary: [
      stop('Copenhagen, Denmark', 'Coloured houses along the harbour, and the first Christmas lights.', NYHAVN, '1 – 3'),
      stop('Hamburg, Germany', 'Brick warehouses, canals and the markets.', HAMBURG, '4 – 5'),
      stop('Budapest, Hungary', 'The Danube, with the parliament lit up at night.', BUDAPEST, '6 – 8'),
      stop('Brussels, Belgium', 'The Grand Place and one last Christmas market.', BRUSSELS, '9 – 10'),
    ],
    includes: ['Return flights', '3-star hotels', 'Transfers between countries', 'Breakfast and dinner every day', 'Cruise', 'Museum visits, entry included', 'Christmas market', 'Private tour guide'],
  }),
  tour({
    slug: 'five-countries', region: 'Europe', place: 'Five Countries', title: 'Across the Heart of Europe', kicker: 'Germany, Netherlands, France, Italy, Austria',
    coords: [2.35, 48.86], landscape: ['culture', 'mountains'], activities: ['culture', 'food', 'family'], months: ['Sep'],
    photos: [PARIS, HALLSTATT], alt: 'The Eiffel Tower above the Seine in Paris', credit: 'Chris Karidis',
    summary: 'One group and five countries: Germany, the Netherlands, France, Italy and Austria. Ask us for the next dates and the full plan.',
    itinerary: [
      stop('Germany', 'Old cathedrals and busy squares.', COLOGNE),
      stop('Netherlands', 'Canals, bridges and bicycles.', AMSTERDAM),
      stop('France', 'Paris and the Eiffel Tower.', PARIS),
      stop('Italy', 'Rome and the Colosseum.', ROME),
      stop('Austria', 'Lakes and mountain villages.', HALLSTATT),
    ],
  }),
  tour({
    slug: 'south-korea', region: 'South Korea', place: 'Seoul', title: 'Winter in Korea', kicker: 'Snow, palaces and city lights',
    coords: [126.98, 37.57], landscape: ['culture', 'mountains'], activities: ['culture', 'food', 'adventure'], months: ['Dec', 'Jan', 'Feb'],
    photos: [PALACE, PAVILION], alt: 'A red palace hall with a green tiled roof and snow on the ground, in Seoul', credit: 'Fili Santillán',
    summary: 'South Korea in its white season: snowy landscapes, a winter festival and the busy streets of Seoul. Ask us for dates and the full plan.',
    itinerary: [
      stop('Snow and a winter festival', 'The country at its whitest.', PAVILION),
      stop('A tour of Seoul', 'Palaces, markets and the city at night.', PALACE),
      stop('K-culture and shopping', 'Time for music, food and the shops.', PAVILION),
    ],
  }),
]

/** Sample tours that stay on the website, between the two groups. Their prices and dates were made up. */
export const KEPT = ['jerusalem', 'dead-sea-masada', 'galilee']
export { inIsrael, abroad }

/** Dated tours for the "Upcoming tours" section. */
export const firstUpcoming = [
  {
    title: 'Mount Hermon', place: 'Israel', date: '2027-01-16', until: '', meeting: '', priceUsd: null, priceIls: 350, price: '', seats: 'Limited',
    text: 'Snow, a cable car ride and brunch together at the top.', includes: 'Comfortable bus\nBrunch\nEntry tickets\nCable car', bring: '',
    image: SNOW, alt: 'A smooth snow-covered slope under a deep blue sky',
  },
  {
    title: 'London & Scotland', place: 'United Kingdom', date: '2027-03-20', until: '2027-03-27', meeting: '', priceUsd: null, priceIls: null, price: '', seats: 'Limited',
    text: 'The famous streets of London, then the castles and landscapes of Scotland.', includes: '', bring: '',
    image: BIG_BEN, alt: 'Big Ben with a red double-decker bus going past',
  },
]
