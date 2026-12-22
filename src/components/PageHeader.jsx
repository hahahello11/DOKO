/** Dark title band shared by the inner pages (the white navigation sits on top of it). */
export default function PageHeader({ eyebrow, title, intro }) {
  return (
    <header className="grain relative overflow-hidden bg-deep px-5 pb-16 pt-36 text-sand md:px-10 md:pb-28 md:pt-52">
      <div className="mx-auto max-w-[1600px]">
        <p className="eyebrow text-brass">{eyebrow}</p>
        <h1 className="display mt-4 max-w-6xl text-balance text-6xl md:text-[7rem]">{title}</h1>
        {intro && <p className="mt-6 max-w-2xl text-lg text-sand/80">{intro}</p>}
      </div>
    </header>
  )
}
