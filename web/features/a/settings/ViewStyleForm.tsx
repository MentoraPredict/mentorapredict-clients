import { COLORS, EMPHASIS, SIZES, partsOf, styleOf, type Color, type Size, type StyleParts } from '@mentorapredict/core/orm/viewStyles'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/atoms/Button'
import { SelectField } from '@/components/molecules/SelectField'
import { styleClass } from '@/views/styleClasses'

interface StyleFormProps {
  /** The element that is being styled, for the title and the sample. */
  label: string
  /** The styles that it has now, as the names of `class`. */
  value: string | undefined
  /** `undefined` takes every style away. */
  onApply: (style: string | undefined) => void
  onCancel: () => void
}

/**
 * The styles of one element: a few switches and two lists, never free CSS, so that a view cannot break the
 * layout. The sample shows the result before it is applied.
 */
export function ViewStyleForm({ label, value, onApply, onCancel }: StyleFormProps) {
  const [parts, setParts] = useState<StyleParts>(() => partsOf(value))
  const first = useRef<HTMLInputElement>(null)
  // The form takes the focus when it opens.
  useEffect(() => first.current?.focus(), [])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onApply(styleOf(parts))
  }

  return (
    <form onSubmit={submit} aria-label={`Estilo de «${label}»`} className="flex flex-wrap items-end gap-x-6 gap-y-3 py-1">
      {(Object.keys(EMPHASIS) as (keyof typeof EMPHASIS)[]).map((name, index) => (
        <label key={name} className="flex min-h-11 items-center gap-2 font-normal">
          <input
            ref={index === 0 ? first : undefined}
            type="checkbox"
            className="size-5"
            checked={parts[name]}
            onChange={(event) => setParts({ ...parts, [name]: event.target.checked })}
          />
          {EMPHASIS[name]}
        </label>
      ))}
      <div className="w-40 font-normal">
        <SelectField label="Tamaño" value={parts.size} onChange={(event) => setParts({ ...parts, size: event.target.value as Size | '' })}>
          <option value="">Normal</option>
          {Object.entries(SIZES).map(([name, text]) => (
            <option key={name} value={name}>
              {text}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="w-48 font-normal">
        <SelectField label="Color" value={parts.color} onChange={(event) => setParts({ ...parts, color: event.target.value as Color | '' })}>
          <option value="">Normal</option>
          {Object.entries(COLORS).map(([name, text]) => (
            <option key={name} value={name}>
              {text}
            </option>
          ))}
        </SelectField>
      </div>
      <p className="w-full text-sm font-normal">
        Así se verá: <span className={styleClass(styleOf(parts))}>{label}</span>
      </p>
      <div className="flex flex-wrap gap-3">
        <Button type="submit">Aplicar estilo</Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
