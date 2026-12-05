import type { ApiClient } from '../api'
import type { components } from './contract'

type Schemas = components['schemas']
export type AccessProviderKind = Schemas['AccessProviderKind']
export type AccessProvider = Schemas['AccessProviderStatus']
export type Role = Schemas['Role']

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
