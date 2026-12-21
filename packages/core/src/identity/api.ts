import type { ApiClient } from '../api'
import type { components } from './contract'

type Schemas = components['schemas']
export type AccessProviderKind = Schemas['AccessProviderKind']
export type AccessProvider = Schemas['AccessProviderStatus']
export type Role = Schemas['Role']
export type UserItem = Schemas['UserItem']
export type PermissionGrant = Schemas['PermissionGrant']
export type DirectPermissions = Schemas['DirectPermissionsResponse']
export type EffectivePermissions = Schemas['EffectivePermissionsResponse']
export type PermissionEffect = 'grants' | 'denials'
export type UserProfileChange = Schemas['UserProfileChange']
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

/** The institution has one connection with Keycloak, shared by all of its Keycloak methods. */
export const KEYCLOAK_PATH = '/v1/keycloak-configuration'
export const KEYCLOAK_HISTORY_PATH = `${KEYCLOAK_PATH}/history`

/** Answers "not-found" while no configuration has been saved. */
export const getKeycloakConfiguration = (api: ApiClient) => api.send<KeycloakConfiguration>('GET', KEYCLOAK_PATH)

export const testKeycloakConfiguration = (api: ApiClient, body: KeycloakConfigurationChange) =>
  api.send<void>('POST', `${KEYCLOAK_PATH}/test`, body)

/** The server tests the connection again and saves only if it works. */
export const saveKeycloakConfiguration = (api: ApiClient, body: KeycloakConfigurationChange) =>
  api.send<void>('PUT', KEYCLOAK_PATH, body, SLOW)

/** Goes back to the configuration the system was installed with. */
export const restoreKeycloakConfiguration = (api: ApiClient, confirmAccountsThatStopWorking: boolean) =>
  api.send<void>(
    'DELETE',
    `${KEYCLOAK_PATH}${confirmAccountsThatStopWorking ? '?confirmAccountsThatStopWorking=true' : ''}`,
    undefined,
    SLOW,
  )

export const listPermissions = (api: ApiClient) =>
  api.send<Schemas['PermissionCatalogueResponse']>('GET', '/v1/permissions')

export const listRoles = (api: ApiClient) => api.send<Schemas['RolesResponse']>('GET', '/v1/roles')

export const createRole = (api: ApiClient, body: Schemas['CreateRoleRequest']) =>
  api.send<Role>('POST', '/v1/roles', body)

const rolePath = (roleId: string) => `/v1/roles/${encodeURIComponent(roleId)}`

/** Replaces the name and the permissions of a custom role. It reaches whoever holds it. */
export const updateRole = (api: ApiClient, roleId: string, body: Schemas['CreateRoleRequest']) =>
  api.send<Role>('PUT', rolePath(roleId), body)

/** Answers "conflict" while some user holds the role. */
export const deleteRole = (api: ApiClient, roleId: string) => api.send<void>('DELETE', rolePath(roleId))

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

/** A local account that administers the system and has no person. The temporary password comes once. */
export const createAdministrativeAccount = (api: ApiClient, body: Schemas['CreateAdministrativeAccountRequest']) =>
  api.send<Schemas['LocalAccountResponse']>('POST', '/v1/administrative-accounts', body)

/** What was given to or taken away from one person, apart from their roles. */
export const readUserPermissions = (api: ApiClient, userId: string) =>
  api.send<DirectPermissions>('GET', `${userPath(userId)}/permissions`)

const permissionPath = (userId: string, effect: PermissionEffect, permission: string) =>
  `${userPath(userId)}/permissions/${effect}/${encodeURIComponent(permission)}`

/**
 * Gives a permission (`grants`, with at least one scope) or denies it (`denials`; without scopes, all of
 * them). If the person loses some reach, the server closes their sessions first.
 */
export const putUserPermission = (
  api: ApiClient,
  userId: string,
  effect: PermissionEffect,
  permission: string,
  scopes: string[],
) => api.send<DirectPermissions>('PUT', permissionPath(userId, effect, permission), { scopes })

export const removeUserPermission = (api: ApiClient, userId: string, effect: PermissionEffect, permission: string) =>
  api.send<DirectPermissions>('DELETE', permissionPath(userId, effect, permission))

/** The permissions of whoever asks, with the denials already applied. */
export const readMyPermissions = (api: ApiClient) => api.send<EffectivePermissions>('GET', '/v1/me/permissions')

/** The users of the institution of the token. */
export const listUsers = (api: ApiClient) => api.send<Schemas['UsersResponse']>('GET', '/v1/users')

/** Answers with the user as it is now. */
export const updateUser = (api: ApiClient, userId: string, body: UserProfileChange) =>
  api.send<UserItem>('PATCH', userPath(userId), body)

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

export const providerHistoryPath = (providerId: string) => `/v1/access-providers/${encodeURIComponent(providerId)}/history`
export const userHistoryPath = (userId: string) => `${userPath(userId)}/history`
