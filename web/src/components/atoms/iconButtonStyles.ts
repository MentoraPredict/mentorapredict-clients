export type IconButtonTone = 'neutral' | 'danger'

const TONES: Record<IconButtonTone, string> = {
  neutral: 'border-control text-ink-soft hover:bg-canvas hover:text-ink',
  danger: 'border-danger/40 bg-danger-soft text-danger hover:bg-danger hover:text-white',
}

/** Shared by IconButton and by the links that look like one: a small square with only an icon. */
export const iconButtonStyles = (tone: IconButtonTone = 'neutral', extra = '') =>
  `inline-flex size-8 shrink-0 items-center justify-center rounded-control border transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${TONES[tone]} ${extra}`
