// TEMPORARY: written by hand from libs/contracts/openapi/identity-service.yaml of
// mentorapredict-services: origin/dev (1b48530) and, for local accounts and sessions, the branch
// feat/MPC-657-idn-local-accounts. RedirectSessionRequest comes from the working tree of
// feat/MPC-613-idn-keycloak-sign-in, still without a commit. The Keycloak configuration comes from
// feat/MPC-675-idn-link-keycloak-accounts (a99dec7), which includes MPC-674 and MPC-676. It has the same shape as the output of
// openapi-typescript, so it can be replaced with the generated types
// (web/scripts/generate-api.mjs) by changing the imports.

type AccessProviderKind = 'LOCAL' | 'KEYCLOAK' | 'OIDC' | 'SAML' | 'ACTIVE_DIRECTORY'

export interface components {
  schemas: {
    SignInRequest: { methodId: string; username: string; password: string; client: 'WEB' | 'MOBILE'; newPassword?: string }
    RedirectSessionRequest: { client: 'WEB' | 'MOBILE'; code: string; codeVerifier: string }
    SessionResponse: { accessToken: string; tokenType: string; expiresAt: string; refreshExpiresAt: string; refreshToken?: string }
    PasswordChangeRequest: { currentPassword: string; newPassword: string }
    CreateLocalAccountRequest: { personId: string; firstName: string; secondName?: string; surname: string }
    CreateAdministrativeAccountRequest: { username: string }
    PermissionGrant: { permission: string; scopes: string[] }
    PermissionScopesRequest: { scopes?: string[] }
    DirectPermissionsResponse: {
      userId: string
      grants: components['schemas']['PermissionGrant'][]
      denials: components['schemas']['PermissionGrant'][]
    }
    EffectivePermissionsResponse: {
      version: string
      grants: components['schemas']['PermissionGrant'][]
      denials: components['schemas']['PermissionGrant'][]
    }
    LocalAccountResponse: { userId: string; username: string; temporaryPassword: string }
    CreateAccountRequest: { personId: string; email: string }
    AccountResponse: { accountId: string }
    PermissionCatalogueResponse: { permissions: string[] }
    CreateRoleRequest: { name: string; permissions: string[] }
    Role: { id: string; name: string; token: string; permissions: string[] }
    RolesResponse: { roles: components['schemas']['Role'][] }
    UnknownPermissionsResponse: { unknownPermissions: string[] }
    SessionRevocationResponse: { userId: string; revokedAt: string }
    UserRolesResponse: { userId: string; roles: string[] }
    AccessProviderKind: AccessProviderKind
    LoginMethod: { id: string; kind: AccessProviderKind; name: string }
    LoginMethodsResponse: { methods: components['schemas']['LoginMethod'][] }
    AccessProviderStatus: {
      id: string
      kind: AccessProviderKind
      name: string
      enabled: boolean
      available: boolean
    }
    AccessProvidersResponse: { providers: components['schemas']['AccessProviderStatus'][] }
    CreateAccessProviderRequest: { kind: AccessProviderKind; name: string }
    AccessProviderSetting: { id: string; enabled: boolean }
    AccessProvidersRequest: { keepLocalAccounts?: boolean; providers: components['schemas']['AccessProviderSetting'][] }
    KeycloakConfigurationView: { baseUrl: string; publicUrl: string; realm: string; clientId: string }
    // Without a secret, the server keeps the saved one. It never returns it.
    KeycloakConfigurationChange: { baseUrl: string; publicUrl: string; realm: string; clientId: string; secret?: string; confirmAccountsThatStopWorking?: boolean }
    KeycloakProblemResponse: {
      reason:
        | 'ADDRESS_NOT_ALLOWED'
        | 'SECRET_REQUIRED'
        | 'UNREACHABLE'
        | 'REALM_NOT_FOUND'
        | 'PUBLIC_ADDRESS_MISMATCH'
        | 'CLIENT_REJECTED'
        | 'MISSING_PERMISSIONS'
        | 'CALLBACK_NOT_ALLOWED'
    }
    KeycloakConfirmationResponse: { accountsThatStopWorking: number }
    UserReference: { userId: string }
    // GET /v1/users without `username` lists the users of the institution. `name` is the first, second and surname
    // joined; an account without a kept name comes with its user name, and without the parts.
    UserItem: {
      userId: string
      username: string
      name: string
      firstName?: string
      secondName?: string
      surname?: string
      /** An https address or a small image as `data:image/…;base64,` (see `picture.ts`). */
      picture?: string
      email?: string
      roles: string[]
      method: AccessProviderKind
      active: boolean
    }
    // PATCH /v1/users/{userId}. An empty `picture` removes it, and without the field it stays. The server decides who may change what.
    UserProfileChange: { firstName: string; secondName?: string; surname: string; picture?: string }
    UsersResponse: { users: components['schemas']['UserItem'][] }
    UserKeycloakAccount: { subject: string; found: boolean; username?: string; email?: string }
    KeycloakAccountItem: { subject: string; username: string; email?: string; firstName?: string; lastName?: string; linkedUserId?: string }
    KeycloakAccountsResponse: { accounts: components['schemas']['KeycloakAccountItem'][] }
    KeycloakAccountLinkRequest: { subject: string }
    KeycloakLinkProblem: { reason: 'USER_NOT_FOUND' | 'ACCOUNT_NOT_FOUND' | 'ACCOUNT_IN_USE' }
  }
}
