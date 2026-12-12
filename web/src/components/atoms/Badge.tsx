import type { ReactNode } from 'react'

const tones = {
  brand: 'bg-brand-soft text-brand',
  neutral: 'border border-line bg-sheet text-ink-soft',
}

export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  )
}
