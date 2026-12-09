import type { ReactNode } from 'react'

export function PageHeader({ title, lead, children }: { title: string; lead: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="max-w-2xl text-ink-soft">{lead}</p>
      {children}
    </div>
  )
}
