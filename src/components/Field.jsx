export const fieldCls = (err) =>
  `mt-2 min-h-12 w-full border-b-2 bg-transparent py-2 text-lg text-ink outline-none transition-colors focus:border-ocean ${err ? 'border-[#9b2c1c]' : 'border-ink/25'}`

/** A labelled line to write on, with its error below. Used by the enquiry and story forms. */
export default function Field({ id, label, optional, error, multiline, ...props }) {
  const Tag = multiline ? 'textarea' : 'input'
  return (
    <div className={multiline ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="block font-medium text-ink">
        {label} {optional && <span className="font-normal text-muted">(optional)</span>}
      </label>
      <Tag id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className={fieldCls(error)} {...props} />
      {error && <p id={`${id}-err`} className="mt-2 text-sm font-medium text-[#9b2c1c]">{error}</p>}
    </div>
  )
}
