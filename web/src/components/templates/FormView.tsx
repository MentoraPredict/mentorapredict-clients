import type { FormView as FormViewDef } from '@mentorapredict/core/orm/views'
import { FormFields, viewTabs, type ViewContext } from '@/components/organisms/FormFields'
import { RecordSheet } from './RecordSheet'

/**
 * A sheet that a view describes: the base template with the fields, the columns and the tabs of the view.
 * A screen with its own header or its own logic uses `FormFields` and `viewTabs` for the parts that the view
 * describes, as the page of a user does.
 */
export function FormView({ view, tabsLabel, ...ctx }: { view: FormViewDef; tabsLabel?: string } & ViewContext) {
  return (
    <RecordSheet
      title={view.title}
      lead={view.lead}
      intro={view.areas.intro.length > 0 ? <FormFields nodes={view.areas.intro} {...ctx} /> : undefined}
      fields={<FormFields nodes={view.areas.left} {...ctx} />}
      secondary={<FormFields nodes={view.areas.right} {...ctx} />}
      tabs={viewTabs(view.areas.tabs, ctx)}
      {...(tabsLabel ? { tabsLabel } : {})}
    />
  )
}
