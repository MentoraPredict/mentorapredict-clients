import type { ReactNode } from 'react'

/** A column of fields. Put two side by side in a grid to fill a wide sheet, as the form of Odoo does. */
export function FieldGroup({ children }: { children: ReactNode }) {
  return <dl className="flex min-w-0 flex-col">{children}</dl>
}

interface FieldProps {
  label: string
  /** The id of the input that holds the value, when the person can change it, so the label names it. */
  htmlFor?: string | undefined
  /** Shown when there is nothing to show, so that an empty value is not mistaken for a missing one. */
  empty?: string
  children?: ReactNode
}

/** One value of a record, with its label on the left and the value on the right. */
export function Field({ label, htmlFor, empty = 'Sin dato', children }: FieldProps) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-4 border-b border-line/60 py-2.5 last:border-b-0 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <dt className="text-sm font-semibold text-ink-soft">
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : label}
      </dt>
      <dd className="min-w-0 break-words">{children ?? <span className="text-ink-soft">{empty}</span>}</dd>
    </div>
  )
}
