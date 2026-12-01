export interface AppConfig {
  oidc: { issuer: string; clientId: string } | null
  /** One installation serves one institution (DOC-UXD-02, section 3). The token has no name. */
  institutionName: string | null
  /** Optional modules of the plan. TEN will provide them; until then they come from the build. */
  activeModules: readonly string[]
}

export function readConfig(env: ImportMetaEnv): AppConfig {
  const issuer = env.VITE_OIDC_ISSUER?.trim()
  const clientId = env.VITE_OIDC_CLIENT_ID?.trim()

  return {
    oidc: issuer && clientId ? { issuer, clientId } : null,
    institutionName: env.VITE_INSTITUTION_NAME?.trim() || null,
    activeModules: (env.VITE_ACTIVE_MODULES ?? '')
      .split(',')
      .map((code) => code.trim())
      .filter(Boolean),
  }
}
