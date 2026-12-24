import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { initSmoothScroll, prefersReducedMotion, resetScroll, scrollToId } from './lib/scroll'
import { navigate, onLinkClick, useAddress } from './lib/nav'
import { describePage, matchRoute, tourPath } from './lib/routes'
import { useContent, useOffline } from './lib/store'
import Preloader from './components/Preloader'
import Nav from './components/Nav'
import Footer from './components/Footer'
import Page from './components/Page'
import { CrashGuard, NotFound, Offline } from './components/Fallbacks'

// Each page is downloaded when it is first opened.
const Home = lazy(() => import('./components/Home'))
const TourDetail = lazy(() => import('./components/TourDetail'))
const Tours = lazy(() => import('./components/Tours'))
const Services = lazy(() => import('./components/Enquiry'))
const Visa = lazy(() => import('./components/Visa'))
const InfoPage = lazy(() => import('./components/InfoPages'))
const AuthPage = lazy(() => import('./components/AuthPage'))
const Account = lazy(() => import('./components/Account'))
const Admin = lazy(() => import('./admin/Admin'))

const AUTH = ['login', 'signup', 'forgot', 'reset']
const SEEN = 'doko-loading-screen-seen'
const seen = () => {
  try {
    return !!sessionStorage.getItem(SEEN)
  } catch {
    return false // storage blocked: the screen simply shows again
  }
}

/** Runs once its page has been downloaded and drawn. */
function Drawn({ onDrawn }) {
  useEffect(onDrawn, [onDrawn])
  return null
}

export default function App() {
  const content = useContent()
  const offline = useOffline()
  const address = useAddress()
  const [route, params] = useMemo(() => {
    const [path, query = ''] = address.split('?')
    return [matchRoute(path), new URLSearchParams(query)]
  }, [address])
  const isAdmin = route.name === 'admin'

  // The loading screen shows once per visit, unless the admin has switched it off.
  const [intro, setIntro] = useState(() => !isAdmin && !seen() && !prefersReducedMotion())
  const showIntro = intro && !isAdmin && !offline && content?.site.brand.loader !== false
  const loaded = !showIntro && !!content
  const endIntro = useCallback(() => {
    try {
      sessionStorage.setItem(SEEN, '1')
    } catch {
      /* storage blocked */
    }
    setIntro(false)
  }, [])

  const [preset, setPreset] = useState(null) // { slug, departure } from a tour page
  const clearPreset = useCallback(() => setPreset(null), [])
  const pendingScroll = useRef(null)

  useEffect(() => {
    initSmoothScroll()
    document.addEventListener('click', onLinkClick)
    return () => document.removeEventListener('click', onLinkClick)
  }, [])

  // After live content changes (admin edits), re-measure scroll animations.
  const firstContent = useRef(true)
  useEffect(() => {
    if (!content) return
    if (firstContent.current) {
      firstContent.current = false
      return
    }
    const id = setTimeout(() => ScrollTrigger.refresh(), 100)
    return () => clearTimeout(id)
  }, [content])

  const goTo = useCallback(
    (id) => {
      if (route.name === 'home') return scrollToId(id)
      pendingScroll.current = id
      navigate('/')
    },
    [route.name],
  )
  const openJourney = useCallback((slug) => navigate(tourPath(slug)), [])
  const planJourney = useCallback(
    (slug, departure = null) => {
      setPreset({ slug, departure })
      goTo('planner')
    },
    [goTo],
  )

  const onHomeReady = useCallback(() => {
    ScrollTrigger.refresh()
    const id = pendingScroll.current || window.location.hash.slice(1)
    pendingScroll.current = null
    if (id && document.getElementById(id)) requestAnimationFrame(() => scrollToId(id, { immediate: true }))
  }, [])

  // A renamed tour: its old address leads to the new one.
  const moved = route.name === 'journey' && content?.redirects[route.slug]
  useEffect(() => {
    if (moved) navigate(tourPath(moved), { replace: true })
  }, [moved])

  const about = useMemo(() => (content ? describePage(route, content) : null), [route, content])
  useEffect(() => {
    if (!about) return
    document.title = about.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', about.description)
  }, [about])

  // After moving to another page, the keyboard and screen readers start at its content.
  const firstPage = useRef(true)
  const onDrawn = useCallback(() => {
    ScrollTrigger.refresh()
    if (firstPage.current) {
      firstPage.current = false
      return
    }
    const main = document.getElementById('main')
    if (main && !main.contains(document.activeElement)) main.focus({ preventScroll: true })
  }, [])

  let page = null
  let key = route.name
  if (content && !moved) {
    if (about.missing) {
      key = 'missing'
      page = <NotFound />
    } else if (about.journey) {
      key = `j-${route.slug}`
      page = <TourDetail journey={about.journey} onPlan={planJourney} onOpen={openJourney} />
    } else if (AUTH.includes(route.name)) page = <AuthPage mode={route.name} params={params} />
    else if (route.name === 'tours') page = <Tours params={params} onOpen={openJourney} />
    else if (route.name === 'services') page = <Services params={params} />
    else if (route.name === 'visa') page = <Visa params={params} />
    else if (route.name === 'account') page = <Account onOpen={openJourney} goTo={goTo} />
    else if (isAdmin) page = <div className="classic"><Admin /></div>
    else if (route.name === 'home') page = <Home ready={loaded} onReady={onHomeReady} onOpen={openJourney} preset={preset} clearPreset={clearPreset} />
    else page = <InfoPage name={route.name} goTo={goTo} />
  }
  const curtain = about?.journey ? about.journey.place : about?.missing ? '404' : about?.name || content?.site.brand.short

  if (!content && offline) return <Offline onRetry={offline} />

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-brass focus:px-5 focus:py-3 focus:text-deep"
      >
        Skip to content
      </a>
      <AnimatePresence>{showIntro && <Preloader onDone={endIntro} waiting={!content} />}</AnimatePresence>
      {content && !isAdmin && <Nav goTo={goTo} solid={AUTH.includes(route.name)} />}
      <div id="page">
        <AnimatePresence mode="wait" onExitComplete={resetScroll}>
          {page && (
            <Page key={key} label={curtain}>
              <CrashGuard>
                <Suspense fallback={<main className="min-h-screen bg-sand" />}>
                  {page}
                  {!isAdmin && <Footer goTo={goTo} chapter={key === 'home'} />}
                  <Drawn onDrawn={onDrawn} />
                </Suspense>
              </CrashGuard>
            </Page>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
