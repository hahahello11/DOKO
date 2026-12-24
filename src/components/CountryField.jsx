// A country: pick it from the list, find it by typing, or write any other. Follows the ARIA combobox pattern.
import { useEffect, useId, useRef, useState } from 'react'
import { prefersReducedMotion } from '../lib/scroll'
import { useContent } from '../lib/store'
import { isSame, knownAs } from '../lib/visa'

const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export default function CountryField({ label, value, onChange, countries }) {
  const w = useContent().site.words.visa
  const id = useId()
  const input = useRef(null)
  const list = useRef(null)
  const box = useRef(null)
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState(null) // null until the visitor writes something
  const [at, setAt] = useState(-1)

  const text = (typed ?? '').trim()
  const name = knownAs(text)
  const found = text ? countries.filter((c) => plain(c).includes(plain(text)) || isSame(c, name)) : countries
  const own = text && !countries.some((c) => isSame(c, name)) ? [{ own: true, name: text }] : []
  const rows = [...found.map((c) => ({ name: c })), ...own]

  const close = () => {
    setOpen(false)
    setTyped(null)
    setAt(-1)
  }
  const choose = (country) => {
    onChange(countries.find((c) => isSame(c, knownAs(country))) || country.trim().slice(0, 60))
    close()
  }
  const show = () => {
    if (open) return
    setOpen(true) // from A, so everyone starts at the same place
  }
  // Leaving the field keeps what was written. An empty field goes back to what it was.
  const leave = () => {
    if (text) choose(text)
    else close()
  }
  const writeOwn = () => {
    setTyped('')
    setAt(-1)
    input.current.focus()
  }

  // The whole list should be on screen when it opens.
  useEffect(() => {
    if (open) box.current.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [open])

  // Keep the marked row in sight, without moving the page.
  useEffect(() => {
    const row = open && at >= 0 && list.current?.children[at]
    if (!row) return
    const ul = list.current
    if (row.offsetTop < ul.scrollTop) ul.scrollTop = row.offsetTop
    else if (row.offsetTop + row.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = row.offsetTop + row.offsetHeight - ul.clientHeight
  }, [open, at])

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return show()
      if (rows.length) setAt((i) => (e.key === 'ArrowDown' ? (i + 1) % rows.length : (i <= 0 ? rows.length : i) - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (open && at >= 0 && rows[at]) choose(rows[at].name)
      else if (text) choose(text)
      else open ? close() : show()
    } else if (e.key === 'Escape' && open) {
      e.preventDefault()
      close()
    }
  }

  return (
    <div className="relative border-b border-ink/20 py-4 transition-colors focus-within:border-ocean">
      <label htmlFor={id} className="block text-sm text-muted">{label}</label>
      <div className="relative">
        <input
          ref={input}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && at >= 0 && rows[at] ? `${id}-${at}` : undefined}
          autoComplete="off"
          spellCheck={false}
          maxLength={60}
          placeholder={w.write}
          value={typed ?? value}
          onChange={(e) => {
            setTyped(e.target.value)
            setOpen(true)
            setAt(e.target.value.trim() ? 0 : -1)
          }}
          onClick={show}
          onFocus={(e) => {
            show()
            e.target.select()
          }}
          onBlur={leave}
          onKeyDown={onKeyDown}
          className="display w-full cursor-pointer text-ellipsis bg-transparent py-1 pr-10 text-4xl leading-tight text-ink outline-none placeholder:text-ink/35 focus:cursor-text md:text-5xl"
        />
        <svg className={`pointer-events-none absolute right-1 top-1/2 h-5 w-5 -translate-y-1/2 text-brass-deep transition-transform duration-300 ${open ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </div>
      {open && (
        // Pressing the mouse here must not take the keyboard away from the field.
        <div ref={box} onMouseDown={(e) => e.preventDefault()} className="absolute scroll-mb-4 inset-x-0 top-full z-20 overflow-hidden rounded-b-sm border border-t-0 border-ink/15 bg-shell shadow-[0_24px_48px_-20px_rgba(7,38,38,0.35)]">
          {!text && (
            <button type="button" tabIndex={-1} onClick={writeOwn} className="flex min-h-12 w-full items-center border-b border-ink/15 px-4 text-left font-semibold text-teal hover:text-ocean">
              {w.other}
            </button>
          )}
          {/* Ten rows show at once; the rest scroll. */}
          <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} data-lenis-prevent className="relative max-h-[25rem] overflow-y-auto overscroll-contain">
            {rows.map((r, i) => (
              <li
                key={r.own ? '+' : r.name}
                id={`${id}-${i}`}
                role="option"
                aria-selected={isSame(r.name, value)}
                onMouseMove={() => at !== i && setAt(i)}
                onClick={() => choose(r.name)}
                className={`flex min-h-10 cursor-pointer items-center px-4 ${i === at ? 'bg-ocean text-sand' : isSame(r.name, value) ? 'font-semibold text-ink' : 'text-ink'}`}
              >
                {r.own ? w.use.replaceAll('{country}', r.name) : r.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
