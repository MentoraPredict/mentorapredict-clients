export interface AppConfig {
  oidc: { issuer: string; clientId: string } | null
  /** One installation serves one institution (DOC-UXD-02, section 3). The token has no name. */
  institutionName: string | null
  /** Optional modules of the plan. TEN will provide them (MPC-655); until then there are none. */
  activeModules: readonly string[]
  /** Base address of the REST API of module A, without a final slash. */
  apiBaseUrl: string
}

export function readConfig(env: ImportMetaEnv): AppConfig {
  const issuer = env.VITE_OIDC_ISSUER?.trim()
  const clientId = env.VITE_OIDC_CLIENT_ID?.trim()

  return {
    oidc: issuer && clientId ? { issuer, clientId } : null,
    institutionName: env.VITE_INSTITUTION_NAME?.trim() || null,
    activeModules: [],
    apiBaseUrl: (env.VITE_API_BASE_URL?.trim() || '/api').replace(/\/+$/, ''),
  }
}
