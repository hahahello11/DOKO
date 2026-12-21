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

/** A heading made of { before, accent, after }; the accent is italic and coloured. */
export function Heading({ h, accentClass = 'text-teal', count = 0 }) {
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
