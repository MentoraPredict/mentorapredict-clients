import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: LucideIcon
  /** What is empty, in a short sentence. */
  title: string
  /** What the person can do about it. */
  children?: ReactNode
  /** The first thing to do, usually a button or a link. */
  action?: ReactNode
}

/** A place with nothing in it yet: it says what that is for and offers the first step. */
export function EmptyState({ icon: Icon, title, children, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 p-8 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <p className="font-semibold">{title}</p>
      {children && <p className="max-w-md text-sm text-ink-soft">{children}</p>}
      {action && <div className="flex flex-wrap justify-center gap-3 pt-1">{action}</div>}
    </div>
  )
}
