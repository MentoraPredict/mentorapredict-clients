import type { InputHTMLAttributes, Ref } from 'react'

export function Input({ className = '', ref, ...props }: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  return (
    <input
      ref={ref}
      className={`min-h-11 w-full rounded-control border border-control bg-sheet px-3 py-2 text-ink read-only:bg-canvas disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-soft aria-invalid:border-danger ${className}`}
      {...props}
    />
  )
}
