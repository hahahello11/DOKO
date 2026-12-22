// What visitors see when something is missing or broken.
import { Component } from 'react'
import { useContent } from '../lib/store'
import PageHeader from './PageHeader'

const button = 'inline-flex min-h-12 items-center px-7 font-medium transition-colors'

export function NotFound() {
  const { site } = useContent()
  const { title, intro } = site.pages.notFound
  const { buttons } = site.words
  return (
    <main id="main" tabIndex={-1} className="bg-sand outline-none">
      <PageHeader eyebrow="404" title={title} intro={intro} />
      <div className="mx-auto flex max-w-[1600px] flex-wrap gap-3 px-5 py-16 md:px-10 md:py-24">
        <a href="/tours" className={`${button} bg-ocean text-sand hover:bg-teal`}>{buttons.allTours}</a>
        <a href="/" className={`${button} border border-ink/25 text-ink hover:border-ocean`}>{buttons.home}</a>
      </div>
    </main>
  )
}

// These two cannot use the admin's wording: they appear when that wording could not be loaded or shown.
function Notice({ title, text, action, onClick }) {
  return (
    <main id="main" className="flex min-h-[100svh] flex-col items-start justify-center bg-deep px-5 text-sand md:px-10">
      <div role="alert">
        <h1 className="display text-5xl md:text-7xl">{title}</h1>
        <p className="mt-6 max-w-md text-lg text-sand/80">{text}</p>
      </div>
      <button type="button" onClick={onClick} className={`${button} mt-8 bg-sand text-deep hover:bg-brass`}>{action}</button>
    </main>
  )
}

export const Offline = ({ onRetry }) => (
  <Notice title="We can’t reach the site." text="Check your connection. This page keeps trying by itself, or you can try now." action="Try again" onClick={onRetry} />
)

export class CrashGuard extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return <Notice title="Something went wrong." text="This page could not be shown. Loading it again usually helps." action="Load again" onClick={() => window.location.reload()} />
  }
}
