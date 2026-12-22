// Render admin-edited text: "\n" becomes a line break, {count}/{Count} the number of journeys.
import { Fragment } from 'react'
import { fillCount } from '../data/site'

export function Lines({ text = '', count = 0 }) {
  const parts = fillCount(text, count).split('\n')
  return parts.map((p, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {p}
    </Fragment>
  ))
}

/** A heading made of { before, accent, after }; the accent is italic. */
export function Heading({ h, accentClass = '', count = 0 }) {
  return (
    <>
      <Lines text={h.before} count={count} />
      {h.accent && (
        <em className={accentClass}>
          <Lines text={h.accent} count={count} />
        </em>
      )}
      <Lines text={h.after} count={count} />
    </>
  )
}

/** Page text written in the admin: blank line = new paragraph, "## " = heading, "- " = list item. */
export function Prose({ text = '' }) {
  const blocks = []
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const l = raw.trim()
    const last = blocks.at(-1)
    if (!l) blocks.push(null)
    else if (l.startsWith('## ')) blocks.push({ type: 'h', text: l.slice(3) })
    else if (l.startsWith('- ')) last?.type === 'ul' ? last.items.push(l.slice(2)) : blocks.push({ type: 'ul', items: [l.slice(2)] })
    else if (last?.type === 'p') last.text += ` ${l}`
    else blocks.push({ type: 'p', text: l })
  }
  return blocks.filter(Boolean).map((b, i) => {
    if (b.type === 'h') return <h2 key={i} className="display mt-14 text-3xl text-ink first:mt-0 md:text-4xl">{b.text}</h2>
    if (b.type === 'ul')
      return (
        <ul key={i} className="mt-5 list-disc space-y-2 pl-5 text-lg text-muted marker:text-brass-deep">
          {b.items.map((x, k) => <li key={k}>{x}</li>)}
        </ul>
      )
    return <p key={i} className="mt-5 text-lg leading-relaxed text-muted">{b.text}</p>
  })
}
