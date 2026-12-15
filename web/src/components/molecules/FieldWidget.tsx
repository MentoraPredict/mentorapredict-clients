import type { FieldDef } from '@mentorapredict/core/orm/model'
import type { FieldNode } from '@mentorapredict/core/orm/views'
import type { ReactNode } from 'react'
import { Badge } from '@/components/atoms/Badge'
import { Input } from '@/components/atoms/Input'
import { Select } from '@/components/atoms/Select'

export interface FieldWidgetProps {
  node: Pick<FieldNode, 'name' | 'widget'>
  def: FieldDef | undefined
  value: unknown
  id: string
  /** The person may change it in this screen. */
  editable: boolean
  disabled?: boolean | undefined
  error?: string | undefined
  onChange?: ((value: string) => void) | undefined
}

/** How a value is shown, and changed when it may be. A module registers its own by name. */
export type FieldWidget = (props: FieldWidgetProps) => ReactNode

export const textOf = (value: unknown) => (value === undefined || value === null ? '' : String(value))

/** What a selection shows for a value: the text of its option, or the value if the model has no such option. */
export const optionText = (def: FieldDef | undefined, value: unknown) => def?.options?.[textOf(value)] ?? textOf(value)

function CharWidget({ def, value, id, editable, disabled, error, onChange }: FieldWidgetProps) {
  if (!editable) return textOf(value)
  return (
    <>
      <Input
        id={id}
        value={textOf(value)}
        disabled={disabled}
        required={def?.required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange?.(event.target.value)}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </>
  )
}

function SelectionWidget({ def, value, id, editable, disabled, onChange }: FieldWidgetProps) {
  if (!editable) return optionText(def, value)
  return (
    <Select id={id} value={textOf(value)} disabled={disabled} className="w-full max-w-72" onChange={(event) => onChange?.(event.target.value)}>
      {Object.entries(def?.options ?? {}).map(([option, text]) => (
        <option key={option} value={option}>
          {text}
        </option>
      ))}
    </Select>
  )
}

export const BUILT_IN_WIDGETS: Readonly<Record<string, FieldWidget>> = {
  char: CharWidget,
  selection: SelectionWidget,
  mono: ({ value }) => <span className="font-mono">{textOf(value)}</span>,
  boolean: ({ value }) => (value ? 'Sí' : 'No'),
  badge: ({ def, value }) => <Badge>{optionText(def, value)}</Badge>,
}

/** The widget that a field has when the view does not name one: by the type of the field. */
const widgetOfType = (def: FieldDef | undefined) => (def?.type === 'selection' ? 'selection' : def?.type === 'boolean' ? 'boolean' : 'char')

/** What a field is shown with: the widget that the view names (from the module's own or the built-in ones), or the one of its type. */
export function FieldValue({ widgets, ...props }: FieldWidgetProps & { widgets?: Readonly<Record<string, FieldWidget>> | undefined }) {
  const name = props.node.widget
  const Widget = (name && (widgets?.[name] ?? BUILT_IN_WIDGETS[name])) || BUILT_IN_WIDGETS[widgetOfType(props.def)] || CharWidget
  return <Widget {...props} />
}
