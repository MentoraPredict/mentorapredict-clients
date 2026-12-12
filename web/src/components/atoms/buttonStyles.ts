export type ButtonVariant = 'primary' | 'secondary' | 'danger'

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-on-brand hover:bg-brand/90',
  danger: 'bg-danger text-white hover:bg-danger/90',
  secondary: 'border border-control bg-sheet text-ink hover:bg-canvas',
}

/** Shared by Button and by the links that look like a button. */
export const buttonStyles = (variant: ButtonVariant = 'primary', extra = '') =>
  `${base} ${variants[variant]} ${extra}`
