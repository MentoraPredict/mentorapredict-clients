/**
 * The styles that a view can give to a field, a column or a piece, as the classes of Odoo (`fw-bold`,
 * `text-danger`…): a short list of names, not free CSS. A view says `class="bold danger"`; each client
 * decides how that looks (the web maps the names to its design tokens), so the same view works on every
 * screen and a person cannot break the layout by writing a style.
 */

export const EMPHASIS = { bold: 'Negrita', italic: 'Cursiva', mono: 'Monoespaciado' } as const
export const SIZES = { small: 'Pequeño', large: 'Grande' } as const
export const COLORS = { muted: 'Atenuado', brand: 'Color de la marca', danger: 'Rojo', warning: 'Ámbar', success: 'Verde' } as const

export type Emphasis = keyof typeof EMPHASIS
export type Size = keyof typeof SIZES
export type Color = keyof typeof COLORS

/** Every name that `class` accepts. */
export const STYLE_TOKENS: readonly string[] = [...Object.keys(EMPHASIS), ...Object.keys(SIZES), ...Object.keys(COLORS)]

/** The style as a form with three choices and three switches. */
export interface StyleParts {
  bold: boolean
  italic: boolean
  mono: boolean
  size: Size | ''
  color: Color | ''
}

export const NO_STYLE: StyleParts = { bold: false, italic: false, mono: false, size: '', color: '' }

const words = (value: string | undefined) => (value ?? '').split(/\s+/).filter(Boolean)

/** The names in `class` that are not styles, so that a mistake is reported instead of ignored. */
export const unknownStyles = (value: string | undefined): string[] => words(value).filter((word) => !STYLE_TOKENS.includes(word))

export function partsOf(value: string | undefined): StyleParts {
  const given = words(value)
  return {
    bold: given.includes('bold'),
    italic: given.includes('italic'),
    mono: given.includes('mono'),
    size: (Object.keys(SIZES) as Size[]).find((size) => given.includes(size)) ?? '',
    color: (Object.keys(COLORS) as Color[]).find((color) => given.includes(color)) ?? '',
  }
}

/** The text of `class` for some parts, always in the same order, or `undefined` when there is no style. */
export function styleOf(parts: StyleParts): string | undefined {
  const names = [parts.bold && 'bold', parts.italic && 'italic', parts.mono && 'mono', parts.size, parts.color].filter(Boolean)
  return names.length > 0 ? names.join(' ') : undefined
}
