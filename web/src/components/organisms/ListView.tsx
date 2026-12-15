import type { ModelDef } from '@mentorapredict/core/orm/model'
import type { ListView as ListViewDef } from '@mentorapredict/core/orm/views'
import type { SearchConfig } from '@mentorapredict/core/query/tableQuery'
import type { ReactNode } from 'react'
import { FieldValue, optionText, textOf, type FieldWidget } from '@/components/molecules/FieldWidget'
import { styleClass } from '@/views/styleClasses'
import { DataTable, type Column } from './DataTable'

type Row = Readonly<Record<string, unknown>>

interface ListViewProps {
  view: ListViewDef
  fields: ModelDef['fields']
  /** The field that identifies a record, for the key of the row and for `{id}` in the link. */
  keyField: string
  rows: readonly Row[]
  widgets?: Readonly<Record<string, FieldWidget>> | undefined
  searchHost?: HTMLElement | null | undefined
  actions?: ReactNode
}

/** A table that a view describes: its columns, its search and its groups, with the layout of every list. */
export function ListView({ view, fields, keyField, rows, widgets, searchHost, actions }: ListViewProps) {
  const columns: Column<Row>[] = view.columns
    .filter((column) => !column.invisible)
    .map((column) => ({
      id: column.id,
      label: column.label ?? fields[column.field]?.label ?? column.field,
      ...(column.sortable ? { sort: (row: Row) => textOf(row[column.field]) } : {}),
      cell: (row: Row) => {
        const value = (
          <FieldValue
            node={{ name: column.field, ...(column.widget ? { widget: column.widget } : {}) }}
            def={fields[column.field]}
            value={row[column.field]}
            id={`${view.id}-${column.id}`}
            editable={false}
            widgets={widgets}
          />
        )
        const style = styleClass(column.class)
        return style ? <span className={style}>{value}</span> : value
      },
    }))

  const search: SearchConfig<Row> = {
    fields: view.searchFields.map((name) => ({
      id: name,
      label: fields[name]?.label ?? name,
      text: (row: Row) => optionText(fields[name], row[name]),
    })),
    groups: view.groupBy.map((name) => ({
      id: name,
      label: fields[name]?.label ?? name,
      keys: (row: Row) => [textOf(row[name])],
      valueLabel: (key: string) => fields[name]?.options?.[key] ?? key,
    })),
  }
  const { rowLink } = view

  return (
    <DataTable
      title={view.title}
      help={view.lead}
      caption={view.title}
      columns={columns}
      rows={rows}
      rowKey={(row) => textOf(row[keyField])}
      search={search}
      searchHost={searchHost}
      actions={actions}
      {...(rowLink ? { rowHref: (row: Row) => rowLink.replace('{id}', encodeURIComponent(textOf(row[keyField]))) } : {})}
    />
  )
}
