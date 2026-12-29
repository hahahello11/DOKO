export const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// Which questions each form asks. Their wording is in site.js (forms).
export const enquiryFields = {
  flights: { asks: ['from', 'to', 'start', 'end', 'travellers'], required: ['from', 'to', 'start'] },
  hotels: { asks: ['to', 'start', 'end', 'travellers'], required: ['to', 'start', 'end'] },
  car: { asks: ['from', 'to', 'start', 'end'], required: ['from', 'start', 'end'] },
  visa: { asks: ['from', 'to', 'purpose', 'start', 'travellers'], required: ['from', 'to'] },
  insurance: { asks: ['to', 'start', 'end', 'travellers'], required: ['to', 'start', 'end'] },
  general: { asks: [], required: ['message'] },
}

// Photographers whose pictures are used outside the tours.
export const credits = [
  'Boris Izmaylov', 'Shalev Cohen', 'Gregory Atkats', 'Jörg Angeli', 'Max Adulyanukosol', 'Claudio Testa', 'Jason Mavrommatis',
  'Adrien Olichon', 'Robby McCullough', 'David Köhler', 'Hasmik Ghazaryan Olson',
  'Rohit Tandon', 'Sebastian Pena Lambarri', 'Samuel Chenard', 'Daniel Arroyo', 'Robert Bye', 'Cosmic Timetraveler',
  'David Emrich', 'Svetlana Gumerova', 'Linus Mimietz', 'Il Vagabiondo', 'Jordan Steranka', 'Alessio Bachetti',
  'Silas Baisch', 'Anna Garden', 'David Becker', 'Fabian Jung', 'Grant Durr', 'Joshua Kettle', 'Sasha / Make Stories Studio',
  // second photos of the newer journeys
  'Sylwia Bartyzel', 'NepTrek', 'Long Nguyen', 'Mayur Sable', 'Nature Photographer', 'digitalarbyter', 'Mario La Pergola',
  'Ugyen Tenzin', 'Matt Dany', 'Sandro Scalco', 'The DK Photography',
  // second photos of the new journeys
  'Toa Heftiba', 'Daniel Lee', 'Sylvain Brison', 'Jaanus Jagomägi', 'Bjorn Snelders', 'Jorge Fernández Salas', 'Johnny Africa', 'OMID VISUALS',
]
