import { useId, type Ref, type SelectHTMLAttributes } from 'react'

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  hint?: string
  error?: string
  ref?: Ref<HTMLSelectElement>
}

/** A labelled native list: it works with the keyboard and with the picker of the phone. */
export function SelectField({ label, hint, error, children, ref, ...props }: SelectFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <select
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={[error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined}
        className="min-h-11 w-full rounded-control border border-control bg-sheet px-3 py-2 text-ink disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-soft aria-invalid:border-danger"
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="text-sm text-ink-soft">
          {hint}
        </p>
      )}
    </div>
  )
}
