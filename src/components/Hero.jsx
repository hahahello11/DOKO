import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { img } from '../data/content'
import { prefersReducedMotion, scrollToId } from '../lib/scroll'
import { useContent } from '../lib/store'
import { Lines } from './Rich'

const ease = [0.16, 1, 0.3, 1]
const FADE_MS = 1400

// Films and text come from the admin's Site content. Home remounts this when the film list changes.
export default function Hero({ ready }) {
  const { site, journeys } = useContent()
  const hero = site.hero
  const clips = hero.clips.filter((c) => c.video)
  const HERO_CLIP_SECONDS = hero.seconds
  const lines = [hero.line1, hero.line2, hero.line3].filter(Boolean)
  const root = useRef(null)
  const videos = useRef([])
  const [playing, setPlaying] = useState(!prefersReducedMotion())
  const [active, setActive] = useState(0)
  // Later clips only start downloading once the first one is playing.
  const [loaded, setLoaded] = useState(() => clips.map((_, i) => i === 0))
  const [canPlay, setCanPlay] = useState(() => clips.map((_, i) => i === 0))
  const [small] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches)

  const playingRef = useRef(playing)
  playingRef.current = playing

  const show = useCallback((i) => {
    const v = videos.current[i]
    if (v) {
      v.currentTime = 0
      if (playingRef.current) v.play().catch(() => {})
    }
    setActive(i)
  }, [])

  // Advance every HERO_CLIP_SECONDS, but only to a clip that can already play.
  useEffect(() => {
    if (!playing || clips.length < 2) return
    const t = setTimeout(() => {
      const next = (active + 1) % clips.length
      if (canPlay[next]) show(next) // otherwise wait: this re-runs once it can play
    }, HERO_CLIP_SECONDS * 1000)
    return () => clearTimeout(t)
  }, [active, playing, canPlay, show, clips.length, HERO_CLIP_SECONDS])

  // Pause clips that are fully hidden, to save battery.
  useEffect(() => {
    const timers = videos.current.map((v, i) => {
      if (!v || i === active) return null
      return setTimeout(() => v.pause(), FADE_MS + 100)
    })
    return () => timers.forEach((t) => t && clearTimeout(t))
  }, [active])

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
        })
        tl.to('[data-hero-media]', { scale: 1.18, yPercent: 12, ease: 'none' }, 0)
          .to('[data-hero-title]', { yPercent: -35, opacity: 0.15, ease: 'none' }, 0)
          .to('[data-hero-meta]', { yPercent: -120, opacity: 0, ease: 'none' }, 0)
          .to('[data-hero-shade]', { opacity: 0.75, ease: 'none' }, 0)
      })
    },
    { scope: root },
  )

  const toggle = () => {
    const v = videos.current[active]
    if (!v) return
    if (playing) {
      videos.current.forEach((x) => x?.pause())
      setPlaying(false)
    } else {
      v.play().catch(() => {})
      setPlaying(true)
      setLoaded((l) => l.map(() => true))
    }
  }

  const clip = clips[active] || clips[0] || { caption: '' }

  return (
    <section ref={root} id="top" aria-label="Introduction" className="grain relative h-[100svh] min-h-[560px] overflow-hidden bg-deep text-sand">
      <div data-hero-media className="absolute inset-0 will-change-transform">
        {clips.map((c, i) => (
          <video
            key={`${i}-${c.video}`}
            ref={(el) => (videos.current[i] = el)}
            className="absolute inset-0 h-full w-full object-cover transition-opacity ease-in-out"
            style={{ opacity: i === active ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
            src={loaded[i] ? (small && c.small) || c.video : undefined}
            poster={i === 0 ? img(hero.poster, 1920) : undefined}
            autoPlay={i === 0 && !prefersReducedMotion()}
            muted
            loop
            playsInline
            preload={i === 0 ? 'metadata' : 'auto'}
            aria-hidden="true"
            onPlaying={i === 0 ? () => setLoaded((l) => l.map(() => true)) : undefined}
            onCanPlayThrough={() => setCanPlay((r) => (r[i] ? r : r.map((x, j) => (j === i ? true : x))))}
          />
        ))}
      </div>
      {/* Extra shade for bright skies, faded in with the clip. */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-deep/55 via-deep/20 to-deep/55 transition-opacity ease-in-out"
        style={{ opacity: clip.bright ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
      />
      <div data-hero-shade className="absolute inset-0 bg-deep opacity-25" />
      <div className="absolute inset-0 bg-gradient-to-b from-deep/50 via-transparent to-deep/80" />

      <div className="relative z-10 mx-auto flex h-full max-w-[1600px] flex-col justify-end px-5 pb-10 md:px-10 md:pb-14">
        <div data-hero-meta>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={ready ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 1, ease, delay: 0.5 }}
            className="eyebrow mb-6 flex items-center gap-3 text-sand/85"
          >
            <span className="inline-block h-px w-10 bg-sun" />
            Chapter 01: {hero.chapter}
          </motion.p>
        </div>

        <h1 data-hero-title className="display text-[17vw] leading-[0.86] md:text-[11.5vw]">
          {lines.map((l, i) => (
            <span key={i} className="-mb-[0.16em] block overflow-hidden pb-[0.22em]">
              <motion.span
                className={`block ${i === 2 ? 'pl-[8vw] italic text-sun' : i === 1 ? 'pl-[22vw] md:pl-[30vw]' : ''}`}
                initial={{ y: '110%' }}
                animate={ready ? { y: 0 } : {}}
                transition={{ duration: 1.3, ease, delay: 0.15 + i * 0.12 }}
              >
                {l}
              </motion.span>
            </span>
          ))}
        </h1>

        <div data-hero-meta>
        <motion.div
          initial={{ opacity: 0 }}
          animate={ready ? { opacity: 1 } : {}}
          transition={{ duration: 1, delay: 0.9 }}
          className="mt-8 flex flex-col gap-6 md:mt-10 md:flex-row md:items-end md:justify-between"
        >
          <p className="max-w-md text-base text-sand/85 md:text-lg">
            <Lines text={hero.subtitle} count={journeys.length} />
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => scrollToId('destinations')}
              className="group flex min-h-12 items-center gap-3 rounded-full bg-sand px-6 font-semibold text-deep transition-colors duration-200 hover:bg-sun"
            >
              Start exploring
              <svg className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7" /></svg>
            </button>
            <button
              onClick={toggle}
              aria-label={playing ? 'Pause background video' : 'Play background video'}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-sand/40 text-sand transition-colors hover:bg-sand/10"
            >
              {playing ? (
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z" /></svg>
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              )}
            </button>
          </div>
        </motion.div>
        </div>
      </div>

      <div className="pointer-events-none absolute right-5 top-1/2 hidden -translate-y-1/2 md:right-10 md:block">
        <AnimatePresence mode="wait">
          <motion.p
            key={`${active}-${clip.caption}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.6 }}
            className="eyebrow text-sand/70 [writing-mode:vertical-rl]"
          >
            {clip.caption}
          </motion.p>
        </AnimatePresence>
      </div>

    </section>
  )
}
