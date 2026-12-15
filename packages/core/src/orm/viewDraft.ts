import { CUSTOM_MODULE, type Edit } from './viewEdit'
import { parseChangesXml } from './viewXml'
import { extendView, type SkippedOp, type View, type ViewExtension } from './views'

/**
 * What the changes of a view would do, before they are saved: the editor of a view keeps the XML that the person is
 * writing (or that the structure builds for them) and, with this, checks that it "compiles" (it is XML that the view
 * understands) and that every change points at something that the view has, and draws the view as it would be.
 */
export type Draft<V extends View> =
  | {
      ok: true
      /** The changes of the text, ready to be saved. */
      changes: Edit[]
      /** The view with the changes of the modules and these ones applied. */
      view: V
      /** The changes of the text that point at something that the view does not have. Empty when the draft can be saved. */
      skipped: SkippedOp[]
    }
  | { ok: false; errors: string[] }

/**
 * `others` are the changes that modules made to the view, in the order that they apply; `text` is the XML of the
 * changes of the person. The changes that are turned off are read but not applied, as the registry does.
 */
export function draftOf<V extends View>(base: V, others: readonly Pick<ViewExtension, 'module' | 'ops' | 'active'>[], text: string): Draft<V> {
  const parsed = parseChangesXml(text, base)
  if (!parsed.ok) return parsed
  const applied = [
    ...others.filter((change) => change.active !== false),
    ...parsed.changes.filter((change) => change.active !== false).map((change) => ({ module: CUSTOM_MODULE, ops: change.ops })),
  ]
  const { view, skipped } = extendView(base, applied)
  return { ok: true, changes: parsed.changes, view, skipped: skipped.filter((item) => item.module === CUSTOM_MODULE) }
}
