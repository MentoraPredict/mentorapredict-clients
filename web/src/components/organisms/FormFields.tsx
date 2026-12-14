import type { ModelDef } from '@mentorapredict/core/orm/model'
import type { ViewNode, WidgetNode } from '@mentorapredict/core/orm/views'
import { Fragment, type ReactNode } from 'react'
import { Field, FieldGroup } from '@/components/molecules/Field'
import { FieldValue, textOf, type FieldWidget } from '@/components/molecules/FieldWidget'
import type { Tab } from '@/components/molecules/Tabs'
import { styleClass } from '@/views/styleClasses'

/** A piece of the screen that is not a field. The screen that owns the logic registers it by the name that the view uses. */
export type Slot = (props: { node: WidgetNode }) => ReactNode

/** What a view needs from the screen that shows it: the record, what may change and who answers. */
export interface ViewContext {
  fields: ModelDef['fields']
  record: Readonly<Record<string, unknown>>
  /** The fields that the person may change in this screen. Others are text, even if the view lists them. */
  editable?: ReadonlySet<string> | undefined
  errors?: Readonly<Record<string, string | undefined>> | undefined
  disabled?: boolean | undefined
  onChange?: ((name: string, value: string) => void) | undefined
  widgets?: Readonly<Record<string, FieldWidget>> | undefined
  slots?: Readonly<Record<string, Slot>> | undefined
  /** Gives the inputs ids that no other view repeats. */
  idPrefix: string
}

interface FormFieldsProps extends ViewContext {
  nodes: readonly ViewNode[]
}

const visible = (node: ViewNode) => !node.invisible

type FieldNode = Extract<ViewNode, { type: 'field' }>

/** A widget node is drawn by the slot that the screen registered for it. */
function WidgetPiece({ node, ctx }: { node: WidgetNode; ctx: ViewContext }) {
  const piece = ctx.slots?.[node.widget]?.({ node })
  const style = styleClass(node.class)
  return <Fragment>{style && piece ? <div className={style}>{piece}</div> : piece}</Fragment>
}

function isEditable(node: FieldNode, ctx: ViewContext): boolean {
  const def = ctx.fields[node.name]
  return !!def && !def.readonly && !node.readonly && !!ctx.editable?.has(node.name)
}

/** The row of one field: its label and its value, as text or as an input. */
function FieldRow({ node, ctx }: { node: FieldNode; ctx: ViewContext }) {
  const def = ctx.fields[node.name]
  const value = ctx.record[node.name]
  const id = `${ctx.idPrefix}-${node.name}`
  const editable = isEditable(node, ctx)
  const style = styleClass(node.class)
  const shown = (
    <FieldValue
      node={node}
      def={def}
      value={value}
      id={id}
      editable={editable}
      disabled={ctx.disabled}
      error={ctx.errors?.[node.name]}
      onChange={ctx.onChange && ((text) => ctx.onChange?.(node.name, text))}
      widgets={ctx.widgets}
    />
  )
  let content: ReactNode = shown
  if (!editable && textOf(value) === '') content = undefined
  else if (style) content = <div className={style}>{shown}</div>
  return (
    <Field label={node.label ?? def?.label ?? node.name} htmlFor={editable ? id : undefined} {...(node.empty ? { empty: node.empty } : {})}>
      {content}
    </Field>
  )
}

/** The rows of a sheet (`Field`s), to put inside a `FieldGroup`. */
export function FormFields({ nodes, ...ctx }: FormFieldsProps) {
  return nodes.filter(visible).map((node) => {
    if (node.type === 'widget') return <WidgetPiece key={node.id} node={node} ctx={ctx} />
    if (node.type === 'tab') return null
    return <FieldRow key={node.id} node={node} ctx={ctx} />
  })
}

/** Consecutive fields go in one group, since a `Field` needs one around it, and a widget goes on its own. */
function TabContent({ nodes, ctx }: { nodes: readonly ViewNode[]; ctx: ViewContext }) {
  const chunks: ViewNode[][] = []
  for (const node of nodes.filter(visible)) {
    const last = chunks.at(-1)
    if (node.type === 'field' && last?.[0]?.type === 'field') last.push(node)
    else chunks.push([node])
  }
  return (
    <div className="flex flex-col gap-4">
      {chunks.map((chunk) =>
        chunk[0]?.type === 'field' ? (
          <FieldGroup key={chunk[0].id}>
            <FormFields nodes={chunk} {...ctx} />
          </FieldGroup>
        ) : (
          <FormFields key={chunk[0]?.id} nodes={chunk} {...ctx} />
        ),
      )}
    </div>
  )
}

/** The tabs of a sheet, from the `tabs` area of its view. The id of a tab is the id of its node. */
export function viewTabs(nodes: readonly ViewNode[], ctx: ViewContext): Tab[] {
  return nodes.flatMap((node) =>
    node.type === 'tab' && !node.invisible ? [{ id: node.id, label: node.label, content: <TabContent nodes={node.children} ctx={ctx} /> }] : [],
  )
}
