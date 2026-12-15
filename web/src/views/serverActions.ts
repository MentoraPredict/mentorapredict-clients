import { createServerActions, createStorageActionStore } from '@mentorapredict/core/orm/serverActions'
import { useSyncExternalStore } from 'react'
import { browserStorage } from './browserStorage'
import { registeredModels } from './registries'

/**
 * The server actions of the application: the ones of the system come from the registered models and the ones
 * that a person adds are kept in the browser until the server can keep them.
 */
export const serverActions = createServerActions(registeredModels, createStorageActionStore(browserStorage()))

/** The actions, and a number that changes with every change of them, so that the screens that list them are drawn again. */
export function useServerActions() {
  const version = useSyncExternalStore(serverActions.subscribe, serverActions.version)
  return { actions: serverActions, version }
}
