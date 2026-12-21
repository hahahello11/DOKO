// The order of the Atlas's gold route: west to east by longitude, so the line
// never wraps across the antimeridian. The Atlas and the Journeys list both use it.
export const byRoute = (journeys) => [...journeys].sort((a, b) => a.coords[0] - b.coords[0] || a.coords[1] - b.coords[1])
