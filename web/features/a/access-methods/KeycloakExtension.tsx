import { KeycloakSettings } from './KeycloakSettings'
import type { ProviderExtensionType } from './ProviderExtension'

/**
 * What a Keycloak method adds to the page of every method: a tab with the connection to its server (address,
 * realm, client and secret). The institution has one connection, so its changes go to the history of the connection.
 */
export const keycloakExtension: ProviderExtensionType = {
  recoverable: ['baseUrl', 'publicUrl', 'realm', 'clientId'],
  tabs: (_, { onChanged, recoverRef }) => [
    {
      id: 'connection',
      label: 'Conexión con Keycloak',
      content: <KeycloakSettings ref={recoverRef} onChanged={onChanged} />,
    },
  ],
}
