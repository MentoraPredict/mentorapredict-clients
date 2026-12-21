import type { ReactNode } from 'react'
import { Card } from '@/components/atoms/Card'
import { FieldGroup } from '@/components/molecules/Field'
import { PageHeader } from '@/components/molecules/PageHeader'
import { Tabs, type Tab } from '@/components/molecules/Tabs'

interface RecordSheetProps {
  title: string
  lead: string
  /** What the record is, above the fields: a description, a logo… */
  intro?: ReactNode
  /** The fields of the left column, as `Field`s. */
  fields: ReactNode
  /** The fields of the right column. */
  secondary: ReactNode
  /** A notice between the fields and the tabs, such as the warning of the form of a view in Odoo. */
  notice?: ReactNode
  /** What only some records have, such as the connection of Keycloak: one tab each, under the fields. */
  tabs?: readonly Tab[]
  /** Names the group of tabs for people who use a screen reader. */
  tabsLabel?: string
}

/**
 * The base page of a record that is edited in place (an access method, the institution…): a title with its "?"
 * and one sheet, as wide as the page, with the fields in two columns, as the form of Odoo. What a kind of
 * record has of its own goes in tabs under the fields. "Guardar" and "Descartar" go in front of the breadcrumbs
 * (`PageActions`) and the history goes below (`RecordHistory`); the screen adds them around this sheet.
 */
export function RecordSheet({ title, lead, intro, fields, secondary, notice, tabs = [], tabsLabel = 'Ajustes del método' }: RecordSheetProps) {
  return (
    <>
      <PageHeader title={title} lead={lead} />
      <Card className="overflow-hidden">
        {intro && <div className="px-6 pt-6">{intro}</div>}
        <div className="grid gap-x-12 p-6 lg:grid-cols-2">
          <FieldGroup>{fields}</FieldGroup>
          <FieldGroup>{secondary}</FieldGroup>
        </div>
        {notice && <div className="px-6 pb-6">{notice}</div>}
        {tabs.length > 0 && <Tabs label={tabsLabel} tabs={tabs} />}
      </Card>
    </>
  )
}

/** The value of a field, as tall as a button, so that the two columns of the sheet line up row by row. */
export function RecordValue({ children }: { children: ReactNode }) {
  return <div className="flex min-h-11 flex-wrap items-center gap-3">{children}</div>
}
