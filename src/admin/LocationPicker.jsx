// Click (or drag) on a world map to set a journey's location. Shows country names
// and the other journeys for reference. Detailed borders load only in the admin.
import { useEffect, useMemo, useRef, useState } from 'react'
import { geoContains, geoEqualEarth, geoGraticule10, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import { IconButton } from './ui'

const W = 960
const H = 500
const ZOOMS = [1, 2, 4, 8, 16]
const valid = (c) => Number.isFinite(c?.[0]) && Number.isFinite(c?.[1])

export default function LocationPicker({ value, onChange, others = [] }) {
  const svg = useRef(null)
  const dragging = useRef(false)
  const [world, setWorld] = useState(null)
  const [zoom, setZoom] = useState(valid(value) ? 4 : 1)
  const [center, setCenter] = useState(valid(value) ? value : [20, 15])
  const [hover, setHover] = useState(null)

  useEffect(() => {
    let live = true
    import('world-atlas/countries-50m.json').then((m) => {
      const topo = m.default
      if (live) setWorld(feature(topo, topo.objects.countries))
    })
    return () => {
      live = false
    }
  }, [])

  const projection = useMemo(() => {
    const p = geoEqualEarth().fitExtent([[10, 10], [W - 10, H - 10]], { type: 'Sphere' })
    if (zoom === 1) return p // whole world, untouched
    p.scale(p.scale() * zoom)
    const [x, y] = p(center)
    const [tx, ty] = p.translate()
    p.translate([tx + W / 2 - x, ty + H / 2 - y])
    return p
  }, [zoom, center])

  const path = useMemo(() => geoPath(projection), [projection])
  const shapes = useMemo(() => (world ? world.features.map((f) => ({ name: f.properties?.name, d: path(f), f })) : []), [world, path])
  const grat = useMemo(() => path(geoGraticule10()), [path])

  const countryAt = (lngLat) => shapes.find((s) => geoContains(s.f, lngLat))?.name

  const toLngLat = (e) => {
    const box = svg.current.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * W
    const y = ((e.clientY - box.top) / box.height) * H
    const ll = projection.invert([x, y])
    if (!ll || !Number.isFinite(ll[0]) || Math.abs(ll[1]) > 90) return null
    return [Math.round(ll[0] * 100) / 100, Math.round(ll[1] * 100) / 100]
  }

  const set = (e) => {
    const ll = toLngLat(e)
    if (ll) onChange(ll)
  }

  const step = (dir) => {
    const i = ZOOMS.indexOf(zoom)
    const next = ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, i + dir))]
    if (valid(value)) setCenter(value)
    setZoom(next)
  }

  const pan = (dx, dy) => {
    // Move the view by a quarter of its width/height.
    const [cx, cy] = projection([center[0], center[1]])
    const ll = projection.invert([cx + dx * W * 0.25, cy + dy * H * 0.25])
    if (ll && Number.isFinite(ll[0])) setCenter([Math.max(-180, Math.min(180, ll[0])), Math.max(-80, Math.min(80, ll[1]))])
  }

  const pin = valid(value) ? projection(value) : null
  const here = valid(value) ? countryAt(value) : null

  return (
    <div>
      <div className="relative overflow-hidden rounded-md border border-ink/15 bg-[#dcefed]">
        <svg
          ref={svg}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full cursor-crosshair touch-none select-none"
          role="application"
          aria-label="World map. Click to place the journey's pin."
          onPointerDown={(e) => {
            dragging.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            set(e)
          }}
          onPointerMove={(e) => {
            if (dragging.current) set(e)
            else {
              const ll = toLngLat(e)
              setHover(ll ? countryAt(ll) || 'Sea' : null)
            }
          }}
          onPointerUp={() => (dragging.current = false)}
          onPointerLeave={() => setHover(null)}
        >
          <path d={grat} fill="none" stroke="#0b7375" strokeOpacity="0.15" strokeWidth="0.6" />
          {shapes.map((s, i) => (
            <path key={i} d={s.d} fill={s.name && s.name === here ? '#ddd0b6' : '#f6f1e7'} stroke="#bfb193" strokeWidth={0.5} />
          ))}
          {!world && (
            <text x={W / 2} y={H / 2} textAnchor="middle" style={{ font: '600 14px "Source Sans 3", sans-serif', fill: '#4a5f5c' }}>
              Loading map…
            </text>
          )}
          {others.filter((o) => valid(o.coords)).map((o) => {
            const [x, y] = projection(o.coords)
            if (x < -20 || x > W + 20 || y < -20 || y > H + 20) return null
            return (
              <g key={o.slug} transform={`translate(${x} ${y})`} pointerEvents="none">
                <circle r="4" fill="#fbf8f2" stroke="#4a5f5c" strokeWidth="1.5" />
                {zoom >= 2 && (
                  <text y="-8" textAnchor="middle" style={{ font: '600 10px "Source Sans 3", sans-serif', fill: '#4a5f5c', letterSpacing: '.05em' }}>
                    {o.place}
                  </text>
                )}
              </g>
            )
          })}
          {pin && (
            <g transform={`translate(${pin[0]} ${pin[1]})`} pointerEvents="none">
              <circle r="14" fill="#f2795b" fillOpacity="0.25" />
              <path d="M0 0 C-7 -10 -9 -14 -9 -19 a9 9 0 1 1 18 0 c0 5 -2 9 -9 19z" fill="#0b3a3a" stroke="#fbf8f2" strokeWidth="1.5" />
              <circle cy="-19" r="3.2" fill="#f2795b" />
            </g>
          )}
        </svg>

        <div className="absolute right-2 top-2 flex flex-col overflow-hidden rounded-md border border-ink/15 bg-shell/95 shadow-sm">
          <IconButton label="Zoom in" disabled={zoom === ZOOMS.at(-1)} onClick={() => step(1)}>
            <span aria-hidden="true" className="text-lg leading-none">+</span>
          </IconButton>
          <IconButton label="Zoom out" disabled={zoom === 1} onClick={() => step(-1)}>
            <span aria-hidden="true" className="text-lg leading-none">−</span>
          </IconButton>
        </div>
        {zoom > 1 && (
          <div className="absolute bottom-2 right-2 grid grid-cols-3 rounded-md border border-ink/15 bg-shell/95 shadow-sm" aria-label="Move the map">
            <span />
            <IconButton label="Move map up" onClick={() => pan(0, -1)}>↑</IconButton>
            <span />
            <IconButton label="Move map left" onClick={() => pan(-1, 0)}>←</IconButton>
            <IconButton label="Centre on pin" disabled={!valid(value)} onClick={() => setCenter(value)}>•</IconButton>
            <IconButton label="Move map right" onClick={() => pan(1, 0)}>→</IconButton>
            <span />
            <IconButton label="Move map down" onClick={() => pan(0, 1)}>↓</IconButton>
            <span />
          </div>
        )}
        <p className="pointer-events-none absolute bottom-2 left-2 rounded bg-shell/90 px-2 py-1 text-xs font-semibold text-muted">
          {hover ? `Click to place in ${hover}` : 'Click the map to place the pin · drag to fine-tune'}
        </p>
      </div>
      <p className="mt-2 text-sm text-ink" aria-live="polite">
        {valid(value) ? (
          <>
            Pin placed{here ? <> in <strong>{here}</strong></> : ' at sea'} · {value[1].toFixed(2)}°, {value[0].toFixed(2)}°
          </>
        ) : (
          <span className="text-muted">No location yet.</span>
        )}
      </p>
    </div>
  )
}
