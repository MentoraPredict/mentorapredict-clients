import { SaveButtons } from '@/components/molecules/SaveButtons'
import { PageActions } from './PageActions'

type SaveActionsProps = Parameters<typeof SaveButtons>[0]

/**
 * The save buttons of a screen in front of the breadcrumbs, where every screen has them. A screen that also
 * has a menu of actions puts `SaveButtons` and the menu inside one `PageActions`, so that they keep their order.
 */
export function SaveActions(props: SaveActionsProps) {
  return props.dirty ? (
    <PageActions>
      <SaveButtons {...props} />
    </PageActions>
  ) : null
}
