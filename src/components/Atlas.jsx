import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { geoEqualEarth, geoGraticule10, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import land110 from 'world-atlas/land-110m.json'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { img } from '../lib/media'
import { useNear } from '../lib/near'
import { useContent } from '../lib/store'
import { byRoute } from '../lib/route'
import { Heading, Lines } from './Rich'
import ChapterLine from './ChapterLine'

// Card slides in from the side you're heading towards.
const slide = {
  enter: (d) => ({ opacity: 0, x: 24 * d }),
  center: { opacity: 1, x: 0 },
  leave: (d) => ({ opacity: 0, x: -24 * d }),
}

const W = 960
const H = 500
const PIN_R = 10
// Rough width of a 14px Source Sans 3 label.
const labelWidth = (text) => text.length * 7.2 + 4
// Candidate spots around a pin, tried in order: above, right, left, below, then further out.
const SPOTS = [
  { x: 0, y: -16, a: 'middle' },
  { x: 13, y: 4, a: 'start' },
  { x: -13, y: 4, a: 'end' },
  { x: 0, y: 24, a: 'middle' },
  { x: 13, y: -12, a: 'start' },
  { x: -13, y: -12, a: 'end' },
  { x: 13, y: 18, a: 'start' },
  { x: -13, y: 18, a: 'end' },
]
const boxFor = ([px, py], spot, w) => {
  const left = spot.a === 'middle' ? px + spot.x - w / 2 : spot.a === 'start' ? px + spot.x : px + spot.x - w
  return { l: left, r: left + w, t: py + spot.y - 11, b: py + spot.y + 3 }
}
const hit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t

/** Give every pin a label spot that avoids other pins, other labels and the map edge. */
function placeLabels(points) {
  const pins = points.map((p) => ({ l: p.xy[0] - PIN_R, r: p.xy[0] + PIN_R, t: p.xy[1] - PIN_R, b: p.xy[1] + PIN_R }))
  const placed = []
  const out = {}
  // Crowded pins first, so they get the best spots.
  const order = points
    .map((p, i) => ({ p, i, near: points.filter((q) => Math.hypot(q.xy[0] - p.xy[0], q.xy[1] - p.xy[1]) < 120).length }))
    .sort((a, b) => b.near - a.near)
  for (const { p, i } of order) {
    const w = labelWidth(p.place)
    let best = null
    let bestScore = Infinity
    for (const [k, spot] of SPOTS.entries()) {
      const box = boxFor(p.xy, spot, w)
      let score = k // prefer earlier spots
      if (box.l < 4 || box.r > W - 4 || box.t < 2 || box.b > H - 2) score += 1000
      score += placed.filter((o) => hit(o, box)).length * 500
      score += pins.filter((o, j) => j !== i && hit(o, box)).length * 300
      if (score < bestScore) {
        bestScore = score
        best = { spot, box }
      }
    }
    placed.push(best.box)
    out[p.slug] = best.spot
  }
  return out
}

export default function Atlas({ onOpen }) {
  const root = useRef(null)
  const { homeJourneys: journeys, featured, site } = useContent()
  const { tours, buttons } = site.words
  const sec = site.sections.atlas
  const [active, setActive] = useState(featured.slug)

  const { landPath, gratPath, routePath, points } = useMemo(() => {
    const land = feature(land110, land110.objects.land)
    const projection = geoEqualEarth().fitExtent([[10, 10], [W - 10, H - 10]], { type: 'Sphere' })
    const path = geoPath(projection)
    // West-to-east by longitude, so the line never wraps across the antimeridian.
    const coords = byRoute(journeys).map((j) => j.coords)
    return {
      landPath: path(land),
      gratPath: path(geoGraticule10()),
      routePath: path({ type: 'LineString', coordinates: coords }),
      // West to east, so the pins open in the order the line reaches them.
      points: byRoute(journeys).map((j) => ({ ...j, xy: projection(j.coords) })),
    }
  }, [journeys])
  const labels = useMemo(() => placeLabels(points), [points])
  const ends = useMemo(() => {
    const byLng = byRoute(journeys)
    return [byLng[0]?.place, byLng.at(-1)?.place]
  }, [journeys])

  useGSAP(
    () => {
      const route = root.current.querySelector('[data-route]')
      const len = route.getTotalLength()
      gsap.set(route, { strokeDasharray: len, strokeDashoffset: len })
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Plays by itself once the map is in view, and again if the visitor scrolls back up and returns.
        gsap
          .timeline({ scrollTrigger: { trigger: '[data-map]', start: 'top 65%', toggleActions: 'play none none reset' } })
          .to(route, { strokeDashoffset: 0, duration: 4, ease: 'none' }, 0)
          .from('[data-pin]', { scale: 0, transformOrigin: 'center', stagger: { amount: 3.6 }, duration: 0.6, ease: 'back.out(1.6)' }, 0)
      })
      mm.add('(prefers-reduced-motion: reduce)', () => gsap.set(route, { strokeDashoffset: 0 }))
    },
    { scope: root, dependencies: [routePath], revertOnUpdate: true },
  )

  const current = journeys.find((j) => j.slug === active) || featured
  // Previous / next follow the gold route: west to east around the world.
  const order = useMemo(() => byRoute(journeys), [journeys])
  const idx = Math.max(0, order.findIndex((j) => j.slug === current.slug))
  const [dir, setDir] = useState(1)
  const step = (d) => {
    setDir(d)
    setActive(order[(idx + d + order.length) % order.length].slug)
  }
  const nextPlace = order[(idx + 1) % order.length]

  // Warm the photos on either side, so stepping through never shows an empty frame.
  const near = useNear(root)
  useEffect(() => {
    if (!near) return
    for (const d of [1, -1]) new Image().src = img(order[(idx + d + order.length) % order.length].image, 800, 520)
  }, [near, order, idx])

  // On a small screen the map shrinks, so pins and the name are drawn larger to stay the same size to the eye.
  const map = useRef(null)
  const [unit, setUnit] = useState(1) // map units per screen pixel
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => e.contentRect.width && setUnit(W / e.contentRect.width))
    ro.observe(map.current)
    return () => ro.disconnect()
  }, [])
  const small = unit > 1.6
  // Fingers are wider than the gaps between pins: a tap picks the nearest one.
  const tapNearest = (e) => {
    if (!small) return
    const box = map.current.getBoundingClientRect()
    const x = (e.clientX - box.left) * unit
    const y = (e.clientY - box.top) * unit
    const far = (p) => Math.hypot(p.xy[0] - x, p.xy[1] - y)
    const best = points.reduce((a, b) => (far(b) < far(a) ? b : a))
    if (far(best) < 36 * unit) setActive(best.slug)
  }
  // The chosen place is drawn last on phones, so its pin and name sit on top.
  const pins = small ? [...points].sort((a, b) => (a.slug === active) - (b.slug === active)) : points
  const nameSpot = (p) => {
    if (!small) return labels[p.slug]
    const half = (p.place.length * 8.5 * unit) / 2
    const x = Math.min(W - 6 - half, Math.max(6 + half, p.xy[0])) - p.xy[0]
    return { x, y: (p.xy[1] < 30 * unit ? 30 : -17) * unit, a: 'middle' }
  }

  return (
    <section ref={root} id="atlas" aria-labelledby="atlas-title" className="relative bg-shell px-5 pb-28 pt-10 md:px-10 md:pb-48 md:pt-14">
      <div className="mx-auto max-w-[1600px]">
        <ChapterLine n="03" title={sec.chapter} />
        <div className="grid gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <h2 id="atlas-title" className="display text-6xl text-ink md:text-8xl">
              <Heading h={sec} count={journeys.length} />
            </h2>
          </div>
          <p className="max-w-md text-muted md:col-span-4 md:col-start-9">
            <Lines
              text={sec.intro.replace('{route}', ends[0] && ends[1] && ends[0] !== ends[1] ? `, from ${ends[0]} to ${ends[1]}` : '')}
              count={journeys.length}
            />
          </p>
        </div>

        <div className="mt-14 grid gap-8 lg:grid-cols-12">
          <div data-map className="relative lg:col-span-8">
            <svg ref={map} onClick={tapNearest} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="group" aria-label="World map of DOKO destinations">
              <path d={gratPath} fill="none" stroke="#0b7375" strokeOpacity="0.12" strokeWidth="0.6" />
              <path d={landPath} fill="#e9e0cd" stroke="#d3c6ad" strokeWidth="0.6" />
              <path data-route d={routePath} fill="none" stroke="#a8834a" strokeWidth="1.4" strokeLinecap="round" />
              {pins.map((p) => {
                const on = p.slug === active
                const name = nameSpot(p)
                return (
                  <g
                    key={p.slug}
                    data-pin
                    role="button"
                    tabIndex={0}
                    aria-pressed={on}
                    aria-label={`${p.place}, ${p.region}`}
                    transform={`translate(${p.xy[0]} ${p.xy[1]})`}
                    onClick={() => !small && setActive(p.slug)}
                    onMouseEnter={() => !small && setActive(p.slug)}
                    onFocus={(e) => e.target.matches(':focus-visible') && setActive(p.slug)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onOpen(p.slug)
                      }
                    }}
                    className="cursor-pointer outline-none [&:focus-visible_circle.ring]:stroke-focus"
                  >
                    <circle r={small ? 12 * unit : 16} fill="transparent" />
                    {on && <circle r={small ? 12 * unit : 13} fill="none" stroke="#0b3a3a" strokeOpacity="0.35" className="animate-ping origin-center [transform-box:fill-box]" />}
                    <circle className="ring" r={small ? (on ? 9 : 6) * unit : on ? 9 : 6} fill={on ? '#0b3a3a' : '#fbf8f2'} stroke="#0b3a3a" strokeWidth={small ? 1.8 * unit : 2} style={{ transition: 'r .3s' }} />
                    <text
                      x={name.x}
                      y={name.y}
                      textAnchor={name.a}
                      className="select-none"
                      style={{ display: small && !on ? 'none' : undefined, font: `500 ${small ? 16 * unit : 14}px "Source Sans 3", sans-serif`, paintOrder: 'stroke', stroke: small ? '#fbfaf6' : 'none', strokeWidth: small ? 4 * unit : 0, fill: on ? '#0b3a3a' : '#4a5f5c', opacity: on ? 1 : 0.85 }}
                    >
                      {p.place}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          <div className="lg:col-span-4">
            {order.length > 1 && (
              <div
                className="flex items-center justify-between gap-4 border-t border-ink/15 py-4"
                role="group"
                aria-label="Browse places"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') step(-1)
                  if (e.key === 'ArrowRight') step(1)
                }}
              >
                <p className="eyebrow min-w-0 truncate text-muted">
                  <span className="tabular-nums text-ink">{String(idx + 1).padStart(2, '0')}</span> / <span className="tabular-nums">{String(order.length).padStart(2, '0')}</span>
                  <span className="hidden sm:inline"> · Next: {nextPlace.place}</span>
                </p>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label={`Previous place: ${order[(idx - 1 + order.length) % order.length].place}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/20 text-ink transition-colors duration-200 hover:border-ocean hover:bg-ocean hover:text-sand"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6" /></svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label={`Next place: ${nextPlace.place}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/20 text-ink transition-colors duration-200 hover:border-ocean hover:bg-ocean hover:text-sand"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </button>
                </div>
              </div>
            )}
            <div aria-live="polite">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.article
                key={current.slug}
                custom={dir}
                variants={slide}
                initial="enter"
                animate="center"
                exit="leave"
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="pt-2"
              >
                <div className="overflow-hidden rounded-sm">
                  <img loading="lazy" src={img(current.image, 800, 520)} alt={current.alt} className="aspect-[16/10] w-full object-cover" />
                </div>
                <p className="eyebrow mt-5 text-teal">
                  {current.region} · {current.coords[1].toFixed(1)}°, {current.coords[0].toFixed(1)}°
                </p>
                <h3 className="display mt-2 text-4xl text-ink md:text-5xl">{current.title}</h3>
                <p className="mt-3 text-muted">{current.summary}</p>
                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink">
                  <span>{current.days} {tours.days}</span>
                  <span>{current.level}</span>
                  <span><span className="inline-block first-letter:uppercase">{tours.from}</span> ${current.price.toLocaleString()}</span>
                </div>
                <a
                  href={`/tours/${current.slug}`}
                  onClick={(e) => {
                    e.preventDefault()
                    onOpen(current.slug)
                  }}
                  className="group mt-6 inline-flex min-h-12 items-center gap-3 bg-ocean px-6 font-medium text-sand transition-colors duration-200 hover:bg-teal"
                >
                  {buttons.seeJourney}
                  <svg className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </a>
              </motion.article>
            </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
