import type { Ref, SelectHTMLAttributes } from 'react'

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  /** `sm` for a list inside a table row, where the rows are dense. */
  size?: 'md' | 'sm'
  ref?: Ref<HTMLSelectElement>
}

const SIZES = { md: 'min-h-11', sm: 'min-h-9' } as const

/** A native list: it works with the keyboard and with the picker of the phone. The width is the caller's. */
export function Select({ size = 'md', className = '', ref, ...props }: SelectProps) {
  return (
    <select
      ref={ref}
      className={`${SIZES[size]} rounded-control border border-control bg-sheet px-3 py-2 text-ink disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-soft aria-invalid:border-danger ${className}`}
      {...props}
    />
  )
}
