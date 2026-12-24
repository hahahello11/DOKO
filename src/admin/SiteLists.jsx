// The two long lists on the Site content page: visa answers and recent tour photos.
import { useId, useState } from 'react'
import { img } from '../lib/media'
import { VISA_KINDS } from '../lib/visa'
import { Button, Err, Icon, IconButton, ImageInput, Label, Text, inputCls } from './ui'

/** The buttons every row shares. */
function RowButtons({ i, n, noun, onMove, onRemove }) {
  return (
    <span className="flex shrink-0">
      <IconButton label={`Move ${noun} ${i + 1} up`} disabled={i === 0} onClick={() => onMove(-1)}>{Icon.up}</IconButton>
      <IconButton label={`Move ${noun} ${i + 1} down`} disabled={i === n - 1} onClick={() => onMove(1)}>{Icon.down}</IconButton>
      <IconButton label={`Remove ${noun} ${i + 1}`} onClick={onRemove}>{Icon.x}</IconButton>
    </span>
  )
}

const actions = (value, onChange) => ({
  edit: (i, patch) => onChange(value.map((x, j) => (j === i ? { ...x, ...patch } : x))),
  move: (i, d) => {
    const next = [...value]
    const [x] = next.splice(i, 1)
    next.splice(i + d, 0, x)
    onChange(next)
  },
  remove: (i) => onChange(value.filter((_, j) => j !== i)),
})

function Select({ label, value, onChange, error, children }) {
  const id = useId()
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} className={`${inputCls(error)} min-h-11`}>{children}</select>
      <Err>{error}</Err>
    </div>
  )
}

const today = () => new Date().toLocaleDateString('en-CA') // 2027-03-09, in local time

export function VisaRules({ value, onChange, words, purposes, errors }) {
  const { edit, move, remove } = actions(value, onChange)
  const [find, setFind] = useState('')
  const [added, setAdded] = useState(-1) // a new answer opens by itself
  const shown = value.map((x, i) => ({ x, i })).filter(({ x }) => `${x.from} ${x.to}`.toLowerCase().includes(find.trim().toLowerCase()))
  const add = () => {
    setFind('')
    setAdded(value.length)
    onChange([...value, { from: value.at(-1)?.from || '', to: '', purpose: '', kind: '', stay: '', time: '', fee: '', papers: '', note: '', checked: '', confirmed: false }])
  }
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="text-sm font-semibold text-ink">Answers: {value.filter((x) => x.confirmed).length} of {value.length} confirmed</p>
        <Text label="Find a country" type="search" value={find} onChange={(e) => setFind(e.target.value)} className="w-full sm:w-56" />
      </div>
      <ul className="mt-4 space-y-2">
        {shown.map(({ x, i }) => {
          const err = (k) => errors[`visa.rules.${i}.${k}`]
          return (
            <li key={i} className="flex items-start gap-1 rounded-md border border-ink/10 bg-sand/60">
              <details open={i === added || undefined} className="min-w-0 flex-1">
                <summary className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
                  <span className="font-semibold text-ink">{x.from || '…'} → {x.to || '…'}</span>
                  <span className="text-muted">{purposes.find((p) => p.id === x.purpose)?.label || 'any reason'} · {words[x.kind] || 'no answer yet'}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${x.confirmed ? 'bg-teal/15 text-teal' : 'bg-sun/25 text-deep'}`}>{x.confirmed ? 'Confirmed' : 'Not shown yet'}</span>
                </summary>
                <div className="grid gap-4 px-4 pb-5 pt-1 md:grid-cols-2">
                  <Text label="Passport" value={x.from} onChange={(e) => edit(i, { from: e.target.value })} error={err('from')} />
                  <Text label="Going to" value={x.to} onChange={(e) => edit(i, { to: e.target.value })} error={err('to')} />
                  <Select label="Reason for travel" value={x.purpose} onChange={(v) => edit(i, { purpose: v })}>
                    <option value="">Any reason</option>
                    {purposes.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </Select>
                  <Select label="Answer" value={x.kind} onChange={(v) => edit(i, { kind: v })} error={err('kind')}>
                    <option value="">Choose…</option>
                    {VISA_KINDS.map((k) => <option key={k} value={k}>{words[k]}</option>)}
                  </Select>
                  <Text label="How long they may stay" value={x.stay} onChange={(e) => edit(i, { stay: e.target.value })} />
                  <Text label="Usual time" value={x.time} onChange={(e) => edit(i, { time: e.target.value })} />
                  <Text label="Your fee" value={x.fee} onChange={(e) => edit(i, { fee: e.target.value })} />
                  <Text label="Checked on" type="date" value={x.checked} onChange={(e) => edit(i, { checked: e.target.value })} />
                  <Text className="md:col-span-2" label="Papers to prepare" hint="(one per line; empty = the general list above)" multiline value={x.papers} onChange={(e) => edit(i, { papers: e.target.value })} />
                  <Text className="md:col-span-2" label="Short explanation" multiline value={x.note} onChange={(e) => edit(i, { note: e.target.value })} />
                  <label className="flex cursor-pointer items-start gap-3 text-sm text-ink md:col-span-2">
                    <input type="checkbox" checked={x.confirmed} onChange={(e) => edit(i, { confirmed: e.target.checked, ...(e.target.checked ? { checked: today() } : {}) })} className="mt-0.5 h-4 w-4 accent-[#0b3a3a]" />
                    I have checked this with the embassy or the official website. Show it to visitors.
                  </label>
                </div>
              </details>
              {!find && <RowButtons i={i} n={value.length} noun="answer" onMove={(d) => move(i, d)} onRemove={() => remove(i)} />}
            </li>
          )
        })}
      </ul>
      <Button variant="ghost" className="mt-3" onClick={add}>{Icon.plus} Add an answer</Button>
    </div>
  )
}

export function RecentPhotos({ value, onChange, errors }) {
  const { edit, move, remove } = actions(value, onChange)
  return (
    <div>
      <ol className="space-y-3">
        {value.map((x, i) => {
          const err = (k) => errors[`recent.photos.${i}.${k}`]
          const text = (k, label, extra) => <Text label={label} value={x[k]} onChange={(e) => edit(i, { [k]: e.target.value })} error={err(k)} {...extra} />
          return (
            <li key={i} className="rounded-md border border-ink/10 bg-sand/60 p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-3 text-sm font-semibold text-ink">
                  {x.image && <img src={img(x.image, 120, 80)} alt="" className="h-8 w-12 rounded object-cover" />}
                  <span className="truncate">{i + 1}. {x.place || 'New photo'}</span>
                </span>
                <RowButtons i={i} n={value.length} noun="photo" onMove={(d) => move(i, d)} onRemove={() => remove(i)} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2"><ImageInput label="Photo" value={x.image} onChange={(image) => edit(i, { image })} error={err('image')} compact /></div>
                {text('place', 'Place')}
                {text('when', 'When', { hint: '(e.g. “March 2027”)' })}
                {text('text', 'Caption', { className: 'md:col-span-2' })}
                {text('alt', 'Describe the photo', { hint: '(screen readers)', className: 'md:col-span-2' })}
              </div>
            </li>
          )
        })}
      </ol>
      {value.length < 40 && <Button variant="ghost" className="mt-3" onClick={() => onChange([...value, { image: '', alt: '', place: '', when: '', text: '' }])}>{Icon.plus} Add a photo</Button>}
    </div>
  )
}
