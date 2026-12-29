// The Atlas's globe. It turns to the chosen place, can be spun by hand, and draws the gold route once.
// Everything that moves is written straight to the SVG, so React doesn't redraw sixty times a second.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { geoDistance, geoGraticule, geoInterpolate, geoOrthographic, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import land110 from 'world-atlas/land-110m.json'
import { gsap } from 'gsap'
import { prefersReducedMotion } from '../lib/scroll'
import { spread } from '../lib/route'

const SIZE = 640
const MID = SIZE / 2
const R = 284
const PIN_R = 10
const LAND = feature(land110, land110.objects.land)
const GRID = geoGraticule().step([20, 20])()
// A fine scale around the edge, like the brass ring of a desk globe.
const TICKS = Array.from({ length: 72 }, (_, i) => {
  const a = (i * Math.PI) / 36
  const [from, to] = [R + 14, R + (i % 6 ? 19 : 25)]
  return `M${(MID + from * Math.cos(a)).toFixed(1)} ${(MID + from * Math.sin(a)).toFixed(1)}L${(MID + to * Math.cos(a)).toFixed(1)} ${(MID + to * Math.sin(a)).toFixed(1)}`
}).join('')

const deg = 180 / Math.PI
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const shortWay = (d) => ((((d + 180) % 360) + 360) % 360) - 180
// Leaning only part of the way keeps the poles near the top and bottom.
const lean = (lat) => clamp(lat * 0.7, -45, 45)
const looking = ({ lng, lat }) => geoOrthographic().rotate([-lng, -lat]).translate([MID, MID]).scale(R).clipAngle(90).precision(0.6)

/** The route's first part: `t` from 0 (nothing) to 1 (all of it). */
function routeUpTo(coords, t) {
  const at = t * (coords.length - 1)
  const k = Math.floor(at)
  const done = coords.slice(0, k + 1)
  if (at > k) done.push(geoInterpolate(coords[k], coords[k + 1])(at - k))
  return { type: 'LineString', coordinates: done }
}

// Rough width of a 15px Source Sans 3 label.
const labelWidth = (text) => text.length * 7.8 + 6
// Candidate spots around a pin, tried in order: above, right, left, below, then further out.
const SPOTS = [
  { x: 0, y: -17, a: 'middle' },
  { x: 14, y: 5, a: 'start' },
  { x: -14, y: 5, a: 'end' },
  { x: 0, y: 26, a: 'middle' },
  { x: 13, y: -13, a: 'start' },
  { x: -13, y: -13, a: 'end' },
  { x: 13, y: 20, a: 'start' },
  { x: -13, y: 20, a: 'end' },
]
const boxFor = ([px, py], spot, w) => {
  const left = spot.a === 'middle' ? px + spot.x - w / 2 : spot.a === 'start' ? px + spot.x : px + spot.x - w
  return { l: left, r: left + w, t: py + spot.y - 13, b: py + spot.y + 4 }
}
const hit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t

/** A label spot for each pin in view, clear of other pins and labels. Where there is no room, the name waits until it is chosen. */
function placeLabels(points, first) {
  const pins = points.map((p) => ({ l: p.xy[0] - PIN_R, r: p.xy[0] + PIN_R, t: p.xy[1] - PIN_R, b: p.xy[1] + PIN_R }))
  const taken = []
  const out = {}
  const order = points.map((p, i) => ({ p, i })).sort((a, b) => (b.p.slug === first) - (a.p.slug === first))
  for (const { p, i } of order) {
    const w = labelWidth(p.place)
    const clear = (spot) => {
      const box = boxFor(p.xy, spot, w)
      return box.l > 2 && box.r < SIZE - 2 && !taken.some((o) => hit(o, box)) && !pins.some((o, j) => j !== i && hit(o, box))
    }
    const spot = SPOTS.find(clear) || (p.slug === first ? SPOTS[0] : null)
    if (!spot) continue
    taken.push(boxFor(p.xy, spot, w))
    out[p.slug] = spot
  }
  return out
}

export default function Globe({ places, active, onPick, onOpen, label }) {
  const svg = useRef(null)
  const here = places.find((p) => p.slug === active) || places[0]
  const coords = useMemo(() => spread(places), [places])
  const aim = coords[places.indexOf(here)]
  // Starts a little to the west, so the globe turns into place when it is first seen.
  const view = useRef(null)
  if (!view.current) view.current = { lng: aim[0] - 80, lat: lean(aim[1]), drawn: 0 }
  const [seen, setSeen] = useState(false)
  const [spots, setSpots] = useState({}) // empty while the globe moves
  const [unit, setUnit] = useState(1) // drawing units per screen pixel
  const small = unit > 1.25

  const draw = useCallback(() => {
    const el = svg.current
    if (!el) return
    const v = view.current
    const projection = looking(v)
    const path = geoPath(projection).digits(1)
    el.querySelector('[data-land]').setAttribute('d', path(LAND) || '')
    el.querySelector('[data-grid]').setAttribute('d', path(GRID) || '')
    const route = (coords.length > 1 && v.drawn > 0 && path(routeUpTo(coords, v.drawn))) || ''
    for (const line of el.querySelectorAll('[data-route]')) line.setAttribute('d', route)
    for (const g of el.querySelectorAll('[data-pin]')) {
      const at = coords[g.dataset.at]
      const near = clamp((1.52 - geoDistance(at, [v.lng, v.lat])) / 0.15, 0, 1) // fades out at the edge
      const [x, y] = projection(at)
      g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)
      g.style.opacity = near
      g.style.pointerEvents = near > 0.5 ? '' : 'none'
    }
  }, [coords])
  useLayoutEffect(draw)

  const inView = useCallback(() => {
    const v = view.current
    const projection = looking(v)
    return places.map((p, i) => ({ ...p, at: coords[i] })).filter((p) => geoDistance(p.at, [v.lng, v.lat]) < 1.4).map((p) => ({ ...p, xy: projection(p.at) }))
  }, [places, coords])
  const settle = useCallback(() => setSpots(placeLabels(inView(), active)), [inView, active])

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.35 })
    io.observe(svg.current)
    const ro = new ResizeObserver(([e]) => e.contentRect.width && setUnit(SIZE / e.contentRect.width))
    ro.observe(svg.current)
    return () => {
      io.disconnect()
      ro.disconnect()
    }
  }, [])

  // Turn to the chosen place, the short way round. A new choice takes over from wherever the globe is.
  const turn = useRef(null)
  useEffect(() => {
    if (!seen) return
    const v = view.current
    const to = { lng: v.lng + shortWay(aim[0] - v.lng), lat: lean(aim[1]), drawn: 1 }
    if (prefersReducedMotion()) {
      Object.assign(v, to)
      draw()
      settle()
      return
    }
    const far = geoDistance([v.lng, v.lat], [to.lng, to.lat])
    if (far > 0.01) setSpots({})
    turn.current = gsap.to(v, { ...to, duration: v.drawn < 1 ? 2.8 : 0.6 + far * 0.5, ease: 'power2.inOut', onUpdate: draw, onComplete: settle })
    return () => turn.current.kill()
  }, [seen, aim, draw, settle])

  // Spin by hand: any direction with a mouse, sideways with a finger so the page still scrolls.
  const grab = useRef(null)
  const dragged = useRef(false)
  const onPointerDown = (e) => {
    dragged.current = false
    if (e.button === 0 && e.isPrimary) grab.current = { x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' }
  }
  const onPointerMove = (e) => {
    const g = grab.current
    if (!g) return
    const [dx, dy] = [e.clientX - g.x, e.clientY - g.y]
    if (!dragged.current) {
      if (Math.hypot(dx, dy) < 6) return
      dragged.current = true
      turn.current?.kill()
      Object.assign(g, { lng: view.current.lng, lat: view.current.lat })
      view.current.drawn = 1
      svg.current.setPointerCapture(e.pointerId)
      setSpots({})
    }
    const k = (unit / R) * deg
    view.current.lng = g.lng - dx * k
    if (!g.touch) view.current.lat = clamp(g.lat + dy * k, -60, 60)
    draw()
  }
  const letGo = () => {
    if (grab.current && dragged.current) settle()
    grab.current = null
  }

  // Fingers are wider than the gaps between pins: a tap picks the nearest one.
  const onClick = (e) => {
    if (dragged.current) return
    const pin = e.target.closest('[data-pin]')
    if (!small) return pin && onPick(pin.dataset.pin)
    const box = svg.current.getBoundingClientRect()
    const far = (p) => Math.hypot(p.xy[0] - (e.clientX - box.left) * unit, p.xy[1] - (e.clientY - box.top) * unit)
    const [best] = inView().sort((a, b) => far(a) - far(b))
    if (best && far(best) < 36 * unit) onPick(best.slug)
  }

  // The chosen place is drawn last, so its pin and name sit on top.
  const pins = places.map((p, at) => ({ p, at })).sort((a, b) => (a.p.slug === here.slug) - (b.p.slug === here.slug))
  const px = small ? unit : 1

  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="group"
      aria-label={label}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      className="h-auto w-full cursor-grab touch-pan-y select-none overflow-visible active:cursor-grabbing"
    >
      <defs>
        <radialGradient id="globe-sea" cx="36%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#1c5f5c" />
          <stop offset="48%" stopColor="#0b3a3a" />
          <stop offset="100%" stopColor="#062020" />
        </radialGradient>
        {/* Laid over the land too: light from the upper left, dusk at the far edge. */}
        <radialGradient id="globe-shade" cx="36%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#fff6df" stopOpacity="0.14" />
          <stop offset="45%" stopColor="#072626" stopOpacity="0" />
          <stop offset="100%" stopColor="#041515" stopOpacity="0.62" />
        </radialGradient>
      </defs>
      <circle cx={MID} cy={MID} r={R + 12} fill="none" stroke="var(--color-brass-deep)" strokeOpacity="0.55" strokeWidth={px} />
      <path d={TICKS} fill="none" stroke="var(--color-brass-deep)" strokeOpacity="0.55" strokeWidth={px} />
      <circle cx={MID} cy={MID} r={R} fill="url(#globe-sea)" />
      <path data-grid fill="none" stroke="#7fcfc8" strokeOpacity="0.13" strokeWidth="0.8" />
      <path data-land fill="#d8c8a6" stroke="#f1e6cb" strokeOpacity="0.55" strokeWidth="0.7" strokeLinejoin="round" />
      <circle cx={MID} cy={MID} r={R} fill="url(#globe-shade)" className="pointer-events-none" />
      <path data-route fill="none" stroke="#062020" strokeOpacity="0.35" strokeWidth={4 * px} strokeLinecap="round" className="pointer-events-none" />
      <path data-route fill="none" stroke="var(--color-action)" strokeWidth={1.8 * px} strokeLinecap="round" className="pointer-events-none" />
      {pins.map(({ p, at }) => {
        const on = p.slug === here.slug
        const spot = small || !spots[p.slug] ? { x: 0, y: -19 * px, a: 'middle' } : spots[p.slug]
        return (
          <g
            key={p.slug}
            data-pin={p.slug}
            data-at={at}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={`${p.place}, ${p.region}`}
            onFocus={(e) => e.target.matches(':focus-visible') && onPick(p.slug)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onOpen(p.slug)
              }
            }}
            className="group cursor-pointer outline-none [&:focus-visible_circle.ring]:stroke-white"
          >
            <circle r={small ? 12 * unit : 16} fill="transparent" />
            {on && <circle r={13 * px} fill="none" stroke="var(--color-action)" strokeOpacity="0.7" className="animate-ping origin-center [transform-box:fill-box]" />}
            <circle className="ring" r={(on ? 8.5 : 6) * px} fill={on ? 'var(--color-action)' : '#fbfaf6'} stroke="#072626" strokeWidth={2 * px} style={{ transition: 'r .3s' }} />
            <text
              x={spot.x}
              y={spot.y}
              textAnchor={spot.a}
              className="pointer-events-none"
              style={{ display: small && !on ? 'none' : undefined, font: `${on ? 600 : 500} ${(small ? 16 : 15) * px}px "Source Sans 3", sans-serif`, paintOrder: 'stroke', stroke: '#072626', strokeWidth: 4 * px, strokeLinejoin: 'round', fill: on ? '#ffffff' : '#fbfaf6', opacity: on || spots[p.slug] ? 1 : 0, transition: 'opacity .3s' }}
            >
              {p.place}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
