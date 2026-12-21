import type { ReactNode } from 'react'
import { CompactTitle } from './CompactTitle'

interface PageHeaderProps {
  title: string
  /** What the screen is for. It goes behind a "?" next to the title, so that it does not take a line. */
  lead?: string
  /** Data of what the screen shows, such as the code of a classroom. It is always seen. */
  meta?: string
  children?: ReactNode
}

/** The title of a screen. The same compact title that the lists have. */
export function PageHeader({ title, lead, meta, children }: PageHeaderProps) {
  return (
    <div className="flex flex-col items-start gap-1">
      <CompactTitle title={title} {...(lead ? { help: lead } : {})} />
      {meta && <p className="text-ink-soft">{meta}</p>}
      {children}
    </div>
  )
}
