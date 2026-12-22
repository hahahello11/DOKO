import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { initSmoothScroll, resetScroll, scrollToId } from './lib/scroll'
import { useContent } from './lib/store'
import Preloader from './components/Preloader'
import Nav from './components/Nav'
import Home from './components/Home'
import TourDetail from './components/TourDetail'
import Footer from './components/Footer'
import Page from './components/Page'
import AuthPage from './components/AuthPage'
import Account from './components/Account'
import Tours from './components/Tours'
import Services from './components/Enquiry'
import InfoPage, { INFO_PAGES } from './components/InfoPages'

// The admin panel is only downloaded by people who open it.
const Admin = lazy(() => import('./admin/Admin'))

// Hash routes: #/journey/:slug, #/tours?country=&activity=&sort=, #/services?type=,
// #/about, #/contact, #/faq, #/terms, #/privacy, #/login, #/signup, #/forgot, #/reset?token=, #/account, #/admin
function parse(hash) {
  const [path, query = ''] = hash.replace(/^#/, '').split('?')
  const params = new URLSearchParams(query)
  const m = path.match(/^\/journey\/([\w-]+)/)
  if (m) return { name: 'journey', slug: m[1] }
  const simple = ['login', 'signup', 'forgot', 'reset', 'account', 'admin', 'tours', 'services', ...Object.keys(INFO_PAGES)]
  const n = path.replace(/^\//, '')
  if (simple.includes(n)) return { name: n, params }
  return { name: 'home' }
}

export const navigate = (to) => {
  window.location.hash = to
}

export default function App() {
  const content = useContent()
  const [route, setRoute] = useState(() => parse(window.location.hash))
  const [timerDone, setTimerDone] = useState(false)
  const [preset, setPreset] = useState(null)
  const pendingScroll = useRef(null)
  const loaded = timerDone && !!content

  useEffect(() => {
    initSmoothScroll()
    const onHash = () => setRoute(parse(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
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
      navigate('#/')
    },
    [route.name],
  )

  const openJourney = useCallback((slug) => navigate(`#/journey/${slug}`), [])

  const planJourney = useCallback(
    (slug) => {
      setPreset(slug)
      goTo('planner')
    },
    [goTo],
  )

  const onHomeReady = useCallback(() => {
    ScrollTrigger.refresh()
    const id = pendingScroll.current
    pendingScroll.current = null
    if (id) requestAnimationFrame(() => scrollToId(id, { immediate: true }))
  }, [])

  const journey = route.name === 'journey' && content ? content.journeys.find((j) => j.slug === route.slug) : null

  let page = null
  let key = route.name
  let label = 'DOKO'
  if (content) {
    if (route.name === 'journey' && journey) {
      key = `j-${journey.slug}`
      label = journey.place
      page = <TourDetail journey={journey} onPlan={planJourney} onOpen={openJourney} goTo={goTo} />
    } else if (['login', 'signup', 'forgot', 'reset'].includes(route.name)) {
      label = route.name === 'signup' ? 'Welcome' : 'Sign in'
      page = <AuthPage mode={route.name} params={route.params} />
    } else if (route.name === 'tours') {
      label = 'All tours'
      page = <Tours params={route.params} onOpen={openJourney} />
    } else if (route.name === 'services') {
      label = 'Services'
      page = <Services params={route.params} />
    } else if (INFO_PAGES[route.name]) {
      label = INFO_PAGES[route.name]
      page = <InfoPage name={route.name} goTo={goTo} />
    } else if (route.name === 'account') {
      label = 'My trips'
      page = <Account onOpen={openJourney} goTo={goTo} />
    } else if (route.name === 'admin') {
      label = 'Admin'
      page = (
        <Suspense fallback={<main className="min-h-screen bg-sand" />}>
          <div className="classic"><Admin /></div>
        </Suspense>
      )
    } else {
      key = 'home'
      page = <Home ready={loaded} onReady={onHomeReady} onOpen={openJourney} preset={preset} clearPreset={() => setPreset(null)} />
    }
  }

  // Browser tab: the page's own name, or the admin's title on the home page.
  const seoTitle = content?.site.seo.title
  const brandName = content?.site.brand.name
  const pageName = journey ? journey.title : key === 'home' ? '' : label
  useEffect(() => {
    if (seoTitle) document.title = pageName ? `${pageName} | ${brandName}` : seoTitle
  }, [seoTitle, brandName, pageName])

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
      <AnimatePresence>{!loaded && <Preloader onDone={() => setTimerDone(true)} />}</AnimatePresence>
      {content && route.name !== 'admin' && <Nav goTo={goTo} solid={['login', 'signup', 'forgot', 'reset'].includes(route.name)} />}
      <AnimatePresence mode="wait" onExitComplete={resetScroll}>
        {page && (
          <Page key={key} label={label}>
            {page}
            {route.name !== 'admin' && <Footer goTo={goTo} chapter={key === 'home'} />}
          </Page>
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}
