interface SectionHeadingProps {
  id: string
  eyebrow: string
  title: string
  lead?: string
  /** On a dark background. */
  light?: boolean
  center?: boolean
}

/** The small label, the title and the line under it that open each section. */
export function SectionHeading({ id, eyebrow, title, lead, light = false, center = false }: SectionHeadingProps) {
  return (
    <header className={`mb-12 max-w-2xl ${center ? 'mx-auto text-center' : ''}`}>
      <p className={`text-sm font-bold tracking-wider uppercase ${light ? 'text-white/80' : 'text-brand'}`}>{eyebrow}</p>
      <h2 id={id} className={`mt-2 text-3xl leading-tight font-bold md:text-4xl ${light ? 'text-white' : 'text-logo-navy'}`}>
        {title}
      </h2>
      {lead && <p className={`mt-4 text-lg ${light ? 'text-white/75' : 'text-ink-soft'}`}>{lead}</p>}
    </header>
  )
}
