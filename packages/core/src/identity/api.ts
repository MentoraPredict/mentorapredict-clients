import type { ApiClient } from '../api'
import type { components } from './contract'

type Schemas = components['schemas']
export type AccessProviderKind = Schemas['AccessProviderKind']
export type AccessProvider = Schemas['AccessProviderStatus']
export type Role = Schemas['Role']
export type KeycloakConfiguration = Schemas['KeycloakConfigurationView']
export type KeycloakConfigurationChange = Schemas['KeycloakConfigurationChange']
export type KeycloakProblem = Schemas['KeycloakProblemResponse']['reason']
export type KeycloakAccount = Schemas['KeycloakAccountItem']
export type KeycloakLinkReason = Schemas['KeycloakLinkProblem']['reason']

// The institution is never sent: the server takes it from the token.
export const createAccount = (api: ApiClient, body: Schemas['CreateAccountRequest']) =>
  api.send<Schemas['AccountResponse']>('POST', '/v1/accounts', body)

export const createLocalAccount = (api: ApiClient, body: Schemas['CreateLocalAccountRequest']) =>
  api.send<Schemas['LocalAccountResponse']>('POST', '/v1/local-accounts', body)

export const changePassword = (api: ApiClient, body: Schemas['PasswordChangeRequest']) =>
  api.send<void>('POST', '/v1/password-changes', body)

export const getAccessProviders = (api: ApiClient) =>
  api.send<Schemas['AccessProvidersResponse']>('GET', '/v1/access-providers')

export const addAccessProvider = (api: ApiClient, body: Schemas['CreateAccessProviderRequest']) =>
  api.send<AccessProvider>('POST', '/v1/access-providers', body)

export const configureAccessProviders = (api: ApiClient, body: Schemas['AccessProvidersRequest']) =>
  api.send<Schemas['AccessProvidersResponse']>('PUT', '/v1/access-providers', body)

// Before it answers, the server checks Keycloak and the accounts.
const SLOW = { timeoutMs: 60_000 }

/** Answers "not-found" while no configuration has been saved. */
export const getKeycloakConfiguration = (api: ApiClient) =>
  api.send<KeycloakConfiguration>('GET', '/v1/keycloak-configuration')

export const testKeycloakConfiguration = (api: ApiClient, body: KeycloakConfigurationChange) =>
  api.send<void>('POST', '/v1/keycloak-configuration/test', body)

/** The server tests the connection again and saves only if it works. */
export const saveKeycloakConfiguration = (api: ApiClient, body: KeycloakConfigurationChange) =>
  api.send<void>('PUT', '/v1/keycloak-configuration', body, SLOW)

/** Goes back to the configuration the system was installed with. */
export const restoreKeycloakConfiguration = (api: ApiClient, confirmAccountsThatStopWorking: boolean) =>
  api.send<void>(
    'DELETE',
    `/v1/keycloak-configuration${confirmAccountsThatStopWorking ? '?confirmAccountsThatStopWorking=true' : ''}`,
    undefined,
    SLOW,
  )

export const listPermissions = (api: ApiClient) =>
  api.send<Schemas['PermissionCatalogueResponse']>('GET', '/v1/permissions')

export const listRoles = (api: ApiClient) => api.send<Schemas['RolesResponse']>('GET', '/v1/roles')

export const createRole = (api: ApiClient, body: Schemas['CreateRoleRequest']) =>
  api.send<Role>('POST', '/v1/roles', body)

const userPath = (userId: string) => `/v1/users/${encodeURIComponent(userId)}`

export const revokeUserSessions = (api: ApiClient, userId: string) =>
  api.send<Schemas['SessionRevocationResponse']>('POST', `${userPath(userId)}/session-revocations`)

export const readUserRoles = (api: ApiClient, userId: string) =>
  api.send<Schemas['UserRolesResponse']>('GET', `${userPath(userId)}/roles`)

export const assignUserRole = (api: ApiClient, userId: string, role: string) =>
  api.send<Schemas['UserRolesResponse']>('PUT', `${userPath(userId)}/roles/${encodeURIComponent(role)}`)

/** The server revokes the sessions of the user before it removes the role. */
export const removeUserRole = (api: ApiClient, userId: string, role: string) =>
  api.send<Schemas['UserRolesResponse']>('DELETE', `${userPath(userId)}/roles/${encodeURIComponent(role)}`)

/** Only finds people with a local account. */
export const findUser = (api: ApiClient, username: string) =>
  api.send<Schemas['UserReference']>('GET', `/v1/users?username=${encodeURIComponent(username)}`)

/** Answers "not-found" while the user has no linked account. */
export const getUserKeycloakAccount = (api: ApiClient, userId: string) =>
  api.send<Schemas['UserKeycloakAccount']>('GET', `${userPath(userId)}/keycloak-account`)

/** By the exact user name or email. */
export const searchKeycloakAccounts = (api: ApiClient, query: string) =>
  api.send<Schemas['KeycloakAccountsResponse']>('GET', `/v1/keycloak-accounts?query=${encodeURIComponent(query)}`)

/** Replaces the previous link, and then the server closes the sessions of the user. */
export const linkKeycloakAccount = (api: ApiClient, userId: string, subject: string) =>
  api.send<void>('PUT', `${userPath(userId)}/keycloak-account`, { subject })

/** The server closes the sessions of the user. */
export const unlinkKeycloakAccount = (api: ApiClient, userId: string) =>
  api.send<void>('DELETE', `${userPath(userId)}/keycloak-account`)

export const KEYCLOAK_HISTORY_PATH = '/v1/keycloak-configuration/history'
export const userHistoryPath = (userId: string) => `${userPath(userId)}/history`
