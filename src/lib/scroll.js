import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let lenis = null

export function initSmoothScroll() {
  if (lenis || prefersReducedMotion()) return lenis
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95 })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis && lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  return lenis
}

export function scrollToId(id, { immediate = false, offset = 0 } = {}) {
  const target = id === 'top' ? 0 : document.getElementById(id)
  if (target === null) return
  if (lenis) {
    lenis.resize() // page height may have just changed (route swap, pin spacers)
    lenis.scrollTo(target, { immediate, force: true, offset, duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) })
  } else if (target === 0) {
    window.scrollTo(0, 0)
  } else {
    target.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth' })
  }
  if (target !== 0) {
    target.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
  }
}

/** For links such as /visa#ask: goes to that part once the page curtain has lifted, which also returns the page to its top. */
export function useArriveAt(id) {
  useEffect(() => {
    if (window.location.hash !== `#${id}`) return
    const wait = setTimeout(() => scrollToId(id, { immediate: true }), 350)
    return () => clearTimeout(wait)
  }, [id])
}

export function resetScroll() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
  window.scrollTo(0, 0)
}

export const lockScroll = (locked) => {
  if (lenis) (locked ? lenis.stop() : lenis.start())
  document.documentElement.style.overflow = locked ? 'hidden' : ''
}
