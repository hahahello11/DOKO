import { useContent } from '../lib/store'

/** Top line of a home page section: chapter number, a hairline, then the chapter name. */
export default function ChapterLine({ of, title, light = false, className = 'mb-14 md:mb-24' }) {
  const { chapters } = useContent()
  return (
    <p className={`flex items-center gap-5 md:gap-8 ${light ? 'text-sand' : 'text-ink'} ${className}`}>
      <span className={`display text-[1.75rem] leading-none md:text-[2rem] ${light ? 'text-brass' : 'text-brass-deep'}`}>
        <span className="sr-only">Chapter </span>
        {chapters[of]}
      </span>
      <span aria-hidden="true" className={`h-px flex-1 ${light ? 'bg-sand/25' : 'bg-ink/20'}`} />
      <span className="text-[0.95rem] leading-none">{title}</span>
    </p>
  )
}
