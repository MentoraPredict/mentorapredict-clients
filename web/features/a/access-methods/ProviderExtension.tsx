import { useState, type ReactNode, type RefObject } from 'react'
import type { Tab } from '@/components/molecules/Tabs'
import { RecordHistory } from '@/components/organisms/RecordHistory'
import { KEYCLOAK_HISTORY_PATH, providerHistoryPath, type AccessProvider, type AccessProviderKind } from '../identity/api'
import { keycloakExtension } from './KeycloakExtension'

/** What a tab of settings offers so that the history can take back earlier values. */
export interface RecoverHandle {
  recover: (values: Record<string, string>) => void
}

/** What the page gives to the tabs of a type. */
export interface ExtensionContext {
  /** To call after the settings of the tab changed, so that the history is read again. */
  onChanged: () => void
  /** The tab that can take back earlier values puts itself here. */
  recoverRef: RefObject<RecoverHandle | null>
}

/** What a type with settings of its own adds to the page that every method has. */
export interface ProviderExtensionType {
  /** The tabs under the sheet, with the settings of the type. */
  tabs: (provider: AccessProvider, context: ExtensionContext) => readonly Tab[]
  /** The fields of the history that the tabs can take back. */
  recoverable: readonly string[]
}

/**
 * The types of access method that have settings of their own. Every method has the same page
 * (`RecordSheet`) and the same history; a type listed here only adds its tabs. A type that is not listed has
 * nothing more to configure. To support another type (OIDC, Active Directory…), write its extension and list it.
 */
const EXTENSIONS: Partial<Record<AccessProviderKind, ProviderExtensionType>> = {
  KEYCLOAK: keycloakExtension,
}

interface ProviderExtensionProps {
  /** The method as the server has it: it exists, so it has an id. */
  provider: AccessProvider
  /** Grows when the method itself changed (turned on, moved), so the history is read again. */
  version?: number
  /** Draws the page of the method with the tabs that the type adds under its sheet. */
  children: (tabs: readonly Tab[]) => ReactNode
}

/** Draws the page of a method with its history below, and the tabs that its type adds, if any. */
export function ProviderExtension({ provider, version = 0, children }: ProviderExtensionProps) {
  // Grows with every change of the settings of the type, so the history is read again.
  const [changes, setChanges] = useState(0)
  // A box that lives as long as the page. It is not a `useRef` because the tabs are drawn in this render and read it later.
  const [recoverBox] = useState<RefObject<RecoverHandle | null>>(() => ({ current: null }))
  const extension = EXTENSIONS[provider.kind]
  const tabs = extension?.tabs(provider, { onChanged: () => setChanges((count) => count + 1), recoverRef: recoverBox }) ?? []

  return (
    <RecordHistory
      path={provider.kind === 'KEYCLOAK' ? KEYCLOAK_HISTORY_PATH : providerHistoryPath(provider.id)}
      version={changes + version}
      {...(extension ? { recovery: { fields: extension.recoverable, apply: (values: Record<string, string>) => recoverBox.current?.recover(values) } } : {})}
    >
      {children(tabs)}
    </RecordHistory>
  )
}
