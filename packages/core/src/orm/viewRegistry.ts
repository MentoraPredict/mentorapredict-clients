import { extendView, type FormView, type ListView, type SkippedOp, type View, type ViewExtension } from './views'

export interface ResolvedView<V extends View> {
  view: V
  /** The changes that did not apply, for a developer to read. */
  skipped: SkippedOp[]
}

const BASE_PRIORITY = 100

/**
 * Where the views live: the ones that a module defines and the changes that other modules make to them.
 * `resolve` gives the final view. It is plain data, so the same registry can be filled from the code of the
 * application or from what the server sends.
 */
export function createViewRegistry(base: readonly View[] = []) {
  const views = new Map<string, View>(base.map((view) => [view.id, view]))
  let extensions: { order: number; extension: ViewExtension }[] = []
  let order = 0
  const listeners = new Set<() => void>()
  // Every change gives a new number, so that a screen knows that it has to read the view again.
  let version = 0
  const changed = () => {
    version += 1
    listeners.forEach((listener) => listener())
  }

  /** The changes to one view, in the order that they apply: by priority and then by arrival. */
  const extensionsOf = (id: string): ViewExtension[] =>
    extensions
      .filter(({ extension }) => extension.view === id)
      .sort((a, b) => (a.extension.priority ?? BASE_PRIORITY) - (b.extension.priority ?? BASE_PRIORITY) || a.order - b.order)
      .map(({ extension }) => extension)

  const resolve = <V extends View>(id: string, type: V['type']): ResolvedView<V> | undefined => {
    const view = views.get(id)
    if (!view || view.type !== type) return undefined
    // A change that was turned off stays in the list but does not touch the view.
    return extendView(view as V, extensionsOf(id).filter((extension) => extension.active !== false))
  }

  return {
    /** Defines a view, or replaces the one with the same id. */
    define(view: View) {
      views.set(view.id, view)
      changed()
    },
    /** A module changes a view. The view may be defined later. */
    extend(extension: ViewExtension) {
      extensions = [...extensions, { order: (order += 1), extension }]
      changed()
    },
    /** Takes back every change of a module. */
    withdraw(module: string) {
      extensions = extensions.filter(({ extension }) => extension.module !== module)
      changed()
    },
    /** Swaps all the changes of a module for a new list, as one change of the registry (the screens draw once). */
    replace(module: string, list: readonly ViewExtension[]) {
      extensions = [
        ...extensions.filter(({ extension }) => extension.module !== module),
        ...list.map((extension) => ({ order: (order += 1), extension })),
      ]
      changed()
    },
    /** The changes of one module, in the order that they were made. */
    ofModule: (module: string): ViewExtension[] =>
      extensions.filter(({ extension }) => extension.module === module).map(({ extension }) => extension),
    form: (id: string) => resolve<FormView>(id, 'form'),
    list: (id: string) => resolve<ListView>(id, 'list'),
    ids: () => [...views.keys()],
    /** The changes that modules have made to a view, in the order that they apply. */
    extensionsOf,
    /** The view as its module defined it, with no change. */
    base: (id: string): View | undefined => views.get(id),
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    version: () => version,
  }
}

export type ViewRegistry = ReturnType<typeof createViewRegistry>
