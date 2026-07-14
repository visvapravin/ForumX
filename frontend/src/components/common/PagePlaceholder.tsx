type PagePlaceholderProps = {
  title: string
  description: string
}

export const PagePlaceholder = ({ title, description }: PagePlaceholderProps) => (
  <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
    <p className="text-sm font-semibold text-cyan-700">Module placeholder</p>
    <h2 className="mt-2 text-2xl font-semibold text-slate-950">{title}</h2>
    <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{description}</p>
  </section>
)
