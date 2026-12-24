/** Arrows, and the previous, next and pause buttons shared by the places slider, the tour list and the itinerary. */
const PATHS = { prev: 'M19 12H5M11 18l-6-6 6-6', next: 'M5 12h14M13 6l6 6-6 6' }

export function Arrow({ to, className = '' }) {
  return (
    <svg className={`h-4 w-4 ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={PATHS[to]} /></svg>
  )
}

export function StepButton({ to, label, onClick, light = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-colors duration-300 ${
        light ? 'border-sand/40 text-sand hover:bg-sand hover:text-deep' : 'border-ink/20 text-ink hover:border-ocean hover:bg-ocean hover:text-sand'
      }`}
    >
      <Arrow to={to} />
    </button>
  )
}

export function PlayButton({ playing, onClick, what, light = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={playing ? `Pause ${what}` : `Play ${what}`}
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${light ? 'text-sand hover:bg-sand/10' : 'text-ink hover:bg-ink/5'}`}
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={playing ? 'M7 5h3v14H7zM14 5h3v14h-3z' : 'M8 5v14l11-7z'} /></svg>
    </button>
  )
}

/** Thin bar that fills while the current step waits its turn. */
export function Progress({ running, seconds, step, light = false }) {
  return (
    <span aria-hidden="true" className={`block h-px w-full overflow-hidden ${light ? 'bg-sand/25' : 'bg-ink/20'}`}>
      {running && <span key={step} className={`autoplay-bar block h-full origin-left ${light ? 'bg-brass' : 'bg-brass-deep'}`} style={{ animationDuration: `${seconds}s` }} />}
    </span>
  )
}
