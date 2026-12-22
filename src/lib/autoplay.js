import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from './scroll'

/**
 * Calls `next` every `seconds` while `ref` crosses the middle of the screen.
 * `step` is what is showing now: when it changes (by itself or by a click), the wait starts again.
 * Spread `hold` on whatever should pause the rotation while it is hovered or keyboard-focused.
 * Visitors who ask for reduced motion start paused.
 */
export function useAutoplay(ref, { seconds, step, next, enabled = true }) {
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [held, setHeld] = useState(false)
  const [seen, setSeen] = useState(false)
  const nextRef = useRef(next)
  nextRef.current = next

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: '-40% 0px -40% 0px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [ref])

  const running = enabled && playing && !held && seen
  useEffect(() => {
    if (!running) return
    const id = setTimeout(() => nextRef.current(), seconds * 1000)
    return () => clearTimeout(id)
  }, [running, step, seconds])

  const hold = {
    // Mouse only: a tap on a phone also "enters", but never leaves.
    onPointerEnter: (e) => e.pointerType === 'mouse' && setHeld(true),
    onPointerLeave: () => setHeld(false),
    onFocus: (e) => e.target.matches(':focus-visible') && setHeld(true),
    onBlur: (e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false),
  }
  return { playing, running, toggle: () => setPlaying((p) => !p), hold }
}
