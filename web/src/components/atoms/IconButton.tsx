import type { ComponentProps, ReactNode } from 'react'
import { iconButtonStyles, type IconButtonTone } from './iconButtonStyles'

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'aria-label' | 'title'> {
  /** What the button does. There is no visible text, so it names the button for everybody. */
  label: string
  /** `danger` is for what removes something. */
  tone?: IconButtonTone
  children: ReactNode
}

/** A small square button with only an icon, for the rows of a table, where a button with text takes too much room. */
export function IconButton({ label, tone = 'neutral', className = '', type = 'button', children, ...props }: IconButtonProps) {
  return (
    <button type={type} aria-label={label} title={label} className={iconButtonStyles(tone, className)} {...props}>
      {children}
    </button>
  )
}
