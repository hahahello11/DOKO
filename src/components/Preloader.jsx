import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useContent } from '../lib/store'
import { SITE_DEFAULTS } from '../data/site'

const ease = [0.76, 0, 0.24, 1]

/** Counts to 100, then lifts. `waiting` holds it there until the content has arrived. The only name on it is DOKO. */
export default function Preloader({ onDone, waiting }) {
  const { since } = (useContent()?.site ?? SITE_DEFAULTS).brand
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
      aria-label="Loading DOKO"
      className="grain fixed inset-0 z-[90] flex flex-col justify-between bg-deep p-6 text-sand md:p-10"
      exit={{ clipPath: 'inset(0 0 100% 0)', transition: { duration: 1, ease } }}
      style={{ clipPath: 'inset(0 0 0% 0)' }}
    >
      <p className="eyebrow min-h-6 text-right text-brass">{since && `Est. ${since}`}</p>
      <div className="overflow-hidden text-center">
        <motion.p
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="display text-[27vw] leading-none tracking-[0.04em] md:text-[20vw]"
        >
          DOKO
        </motion.p>
      </div>
      <p className="display text-right text-6xl lining-nums tabular-nums md:text-8xl">{count}</p>
    </motion.div>
  )
}
