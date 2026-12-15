/**
 * How the web draws the style names that a view may use (`class="bold danger"`, see `viewStyles.ts` in core).
 * The names are written out in full so that Tailwind finds them; a name that is not here is ignored, so a
 * view can never put a class of its own on the page.
 */
const CLASSES: Readonly<Record<string, string>> = {
  bold: 'font-bold',
  italic: 'italic',
  mono: 'font-mono',
  small: 'text-sm',
  large: 'text-lg',
  muted: 'text-ink-soft',
  brand: 'text-brand',
  danger: 'text-danger',
  warning: 'text-warning',
  success: 'text-success',
}

/** The classes for a `class` of a view, or an empty text when it has no style. */
export const styleClass = (value: string | undefined): string =>
  (value ?? '')
    .split(/\s+/)
    .flatMap((name) => CLASSES[name] ?? [])
    .join(' ')
