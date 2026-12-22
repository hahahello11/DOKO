import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useContent } from '../lib/store'
import { SITE_DEFAULTS } from '../data/site'

const ease = [0.76, 0, 0.24, 1]

/** Counts to 100, then lifts. `waiting` holds it there until the content has arrived. */
export default function Preloader({ onDone, waiting }) {
  const { brand, words } = useContent()?.site ?? SITE_DEFAULTS
  const [count, setCount] = useState(0)
  const [counted, setCounted] = useState(false)

  useEffect(() => {
    let raf
    const start = performance.now()
    const dur = 1700
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur)
      setCount(Math.round((1 - Math.pow(1 - p, 3)) * 100))
      if (p < 1) raf = requestAnimationFrame(tick)
      else setCounted(true)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    if (!counted || waiting) return
    const id = setTimeout(onDone, 250)
    return () => clearTimeout(id)
  }, [counted, waiting, onDone])

  return (
    <motion.div
      role="status"
      aria-label={`Loading ${brand.name}`}
      className="grain fixed inset-0 z-[90] flex flex-col justify-between bg-deep p-6 text-sand md:p-10"
      exit={{ clipPath: 'inset(0 0 100% 0)', transition: { duration: 1, ease } }}
      style={{ clipPath: 'inset(0 0 0% 0)' }}
    >
      <div className="eyebrow flex justify-between text-brass">
        <span>{brand.name}</span>
        {brand.since && <span>Est. {brand.since}</span>}
      </div>
      <div className="-mb-[4vw] overflow-hidden pb-[4vw] md:-mb-[2.6vw] md:pb-[2.6vw]">
        <motion.p
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="display text-[18vw] leading-none md:text-[12vw]"
        >
          {words.menu.loadingTitle} <em>{words.menu.loadingAccent}</em>
        </motion.p>
      </div>
      <div className="flex items-end justify-between">
        <p className="max-w-xs text-sm text-sand/70">{brand.loading}</p>
        <span className="display text-6xl lining-nums tabular-nums md:text-8xl">{count}</span>
      </div>
    </motion.div>
  )
}
