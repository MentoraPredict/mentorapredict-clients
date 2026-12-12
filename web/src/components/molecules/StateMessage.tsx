import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

const tones = {
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
}

interface StateMessageProps {
  icon: LucideIcon
  tone?: keyof typeof tones
  title: string
  body: string
  children?: ReactNode
}

/** Screen states: no permission, error, expired session (DOC-UXD-02, section 8). */
export function StateMessage({ icon: Icon, tone = 'info', title, body, children }: StateMessageProps) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span className={`flex size-14 items-center justify-center rounded-full ${tones[tone]}`}>
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="max-w-md text-ink-soft">{body}</p>
      {children && <div className="flex w-full flex-wrap justify-center gap-3 pt-2">{children}</div>}
    </div>
  )
}
