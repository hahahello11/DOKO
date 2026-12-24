// The order of the Atlas's gold route: west to east by longitude, so the line
// never wraps across the antimeridian. Every other list keeps the admin's order.
export const byRoute = (journeys) => [...journeys].sort((a, b) => a.coords[0] - b.coords[0] || a.coords[1] - b.coords[1])

/**
 * Where each pin is drawn on the globe. Places closer than `gap` degrees (Nepal has five) are
 * eased apart, so every one can be seen and picked. The cards still show the true position.
 */
export function spread(places, gap = 3) {
  const at = places.map((p) => [...p.coords])
  for (let round = 0; round < 60; round++) {
    let moved = false
    for (let i = 0; i < at.length; i++)
      for (let k = i + 1; k < at.length; k++) {
        const flat = Math.max(0.2, Math.cos((at[i][1] * Math.PI) / 180))
        let dx = (at[k][0] - at[i][0]) * flat
        let dy = at[k][1] - at[i][1]
        let d = Math.hypot(dx, dy)
        if (d >= gap - 0.05) continue
        if (d < 0.001) [dx, dy, d] = [Math.cos(k), Math.sin(k), 1]
        const push = (gap - Math.hypot((at[k][0] - at[i][0]) * flat, at[k][1] - at[i][1])) / 2
        at[i] = [at[i][0] - ((dx / d) * push) / flat, at[i][1] - (dy / d) * push]
        at[k] = [at[k][0] + ((dx / d) * push) / flat, at[k][1] + (dy / d) * push]
        moved = true
      }
    if (!moved) break
  }
  return at.map(([lng, lat]) => [lng, Math.min(85, Math.max(-85, lat))])
}
