import type { GroupNode } from '@mentorapredict/core/query/tableQuery'
import { useMemo, useState } from 'react'

function flipped(previous: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(previous)
  if (!next.delete(id)) next.add(id)
  return next
}

/** The open groups and the selected rows of the list. */
export function useSelection<T>(
  { shown, tree, visible }: { shown: readonly T[]; tree: GroupNode<T>[]; visible: readonly T[] },
  rowKey: (row: T) => string,
) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const grouped = tree.length > 0

  // The rows that can be seen now: the page, or the rows of the groups that are open.
  const rendered = useMemo(() => {
    const collect = (nodes: GroupNode<T>[]): T[] =>
      nodes.flatMap((node) => (open.has(node.id) ? [...collect(node.children), ...node.rows] : []))
    return grouped ? collect(tree) : visible
  }, [grouped, tree, visible, open])
  const chosen = shown.filter((item) => selected.has(rowKey(item)))
  const allRendered = rendered.length > 0 && rendered.every((item) => selected.has(rowKey(item)))
  const someRendered = rendered.some((item) => selected.has(rowKey(item)))

  const toggleRendered = () =>
    setSelected((previous) => {
      const next = new Set(previous)
      for (const item of rendered) {
        if (allRendered) next.delete(rowKey(item))
        else next.add(rowKey(item))
      }
      return next
    })

  return {
    open,
    rendered,
    chosen,
    allRendered,
    someRendered,
    has: (item: T) => selected.has(rowKey(item)),
    clear: () => setSelected(new Set()),
    selectShown: () => setSelected(new Set(shown.map(rowKey))),
    toggleRendered,
    toggleRow: (item: T) => setSelected((previous) => flipped(previous, rowKey(item))),
    toggleGroup: (id: string) => setOpen((previous) => flipped(previous, id)),
  }
}

export type Selection<T> = ReturnType<typeof useSelection<T>>

/** The state of the box of the header. */
export const selectAllOf = <T>({ allRendered, someRendered, rendered, toggleRendered }: Selection<T>) => ({
  checked: allRendered,
  partly: someRendered && !allRendered,
  disabled: rendered.length === 0,
  onChange: toggleRendered,
})
