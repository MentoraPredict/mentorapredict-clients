import { identityViews } from '@mentorapredict/core/identity/userViews'
import { createViewRegistry, type ViewRegistry } from '@mentorapredict/core/orm/viewRegistry'
import { createCustomizations, createStorageViewStore, type Customizations } from '@mentorapredict/core/orm/viewStore'
import { browserStorage } from './browserStorage'
import { createContext, useContext, useMemo, useSyncExternalStore } from 'react'

/**
 * The views of the application. A module adds its views with `define` and changes the ones of others with
 * `extend`, at the moment it loads, and the screens that use them draw the new version without more code.
 */
export const appViews: ViewRegistry = createViewRegistry(identityViews)

/**
 * The changes that a person makes to the views from "Configuración > Vistas": they are applied on top of every
 * module and kept in the browser until the server can keep them (`GetViews`, `SaveView`).
 */
export const customizations: Customizations = createCustomizations(appViews, createStorageViewStore(browserStorage()))

const ViewsContext = createContext<ViewRegistry>(appViews)

/** Gives a screen, or a test, a registry of its own. Without it, the registry of the application is used. */
export const ViewsProvider = ViewsContext.Provider

/** The registry that this screen sees, and a number that changes with every change of it. */
export function useViewRegistry() {
  const registry = useContext(ViewsContext)
  // A change in the registry draws the screens that use it again.
  const version = useSyncExternalStore(registry.subscribe, registry.version)
  return { registry, version }
}

export function useFormView(id: string) {
  const { registry, version } = useViewRegistry()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `version` is what tells that the registry changed.
  return useMemo(() => registry.form(id), [registry, id, version])
}

export function useListView(id: string) {
  const { registry, version } = useViewRegistry()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `version` is what tells that the registry changed.
  return useMemo(() => registry.list(id), [registry, id, version])
}
