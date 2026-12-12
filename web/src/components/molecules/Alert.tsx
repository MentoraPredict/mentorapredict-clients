import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

const tones = {
  info: { icon: Info, box: 'border-info bg-info-soft', mark: 'text-info' },
  success: { icon: CircleCheck, box: 'border-success bg-success-soft', mark: 'text-success' },
  warning: { icon: TriangleAlert, box: 'border-warning bg-warning-soft', mark: 'text-warning' },
  danger: { icon: CircleAlert, box: 'border-danger bg-danger-soft', mark: 'text-danger' },
}

interface AlertProps {
  tone?: keyof typeof tones
  title: string
  /** For the result of an action: it takes the focus, so it is read and seen. */
  focus?: boolean
  children?: ReactNode
}

export function Alert({ tone = 'info', title, focus = false, children }: AlertProps) {
  const { icon: Icon, box, mark } = tones[tone]
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (focus) ref.current?.focus()
  }, [focus, title])

  return (
    <div
      ref={ref}
      tabIndex={focus ? -1 : undefined}
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      className={`flex gap-3 rounded-card border p-4 ${box}`}
    >
      <Icon className={`mt-0.5 size-5 shrink-0 ${mark}`} aria-hidden="true" />
      <div className="flex min-w-0 flex-col items-start gap-2">
        <p className="font-semibold">{title}</p>
        {children}
      </div>
    </div>
  )
}
