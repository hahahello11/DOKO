// Email or WhatsApp: the choice under a form, and the last step after sending. The number and the choice are set in the admin.
import { useContent } from '../lib/store'
import { sendWays } from '../lib/whatsapp'

/** Shown only when the visitor has a choice. */
export default function SendWay({ value, onChange, name }) {
  const { brand, words } = useContent().site
  const ways = sendWays(brand)
  if (ways.length < 2) return null
  return (
    <fieldset>
      <legend className="font-medium text-ink">{words.whatsapp.how}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {ways.map((x) => (
          <label key={x} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-full border border-ink/20 px-5 text-ink transition-colors hover:border-ocean has-checked:border-ocean has-checked:bg-ocean has-checked:text-sand has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus">
            <input type="radio" name={name} value={x} checked={(value || ways[0]) === x} onChange={() => onChange(x)} className="h-4 w-4 accent-[#c9a96e]" />
            {words.whatsapp[x]}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function OpenWhatsApp({ href }) {
  const w = useContent().site.words.whatsapp
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-12 items-center bg-ocean px-7 font-medium text-sand transition-colors duration-200 hover:bg-teal">
      {w.open}
    </a>
  )
}
