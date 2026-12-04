export interface AppConfig {
  oidc: { issuer: string; clientId: string } | null
  /** One installation serves one institution (DOC-UXD-02, section 3). The token has no name. */
  institutionName: string | null
  /** Optional modules of the plan. TEN will provide them (MPC-655); until then there are none. */
  activeModules: readonly string[]
  /**
   * Base address of the REST API of module A, without a final slash. Null when a deployed build has
   * no HTTPS address.
   */
  apiBaseUrl: string | null
}

/** Names of your own computer, where the servers of Vite forward `/api` to identity-service. */
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']

/**
 * On your computer, `/api` is enough. A deployed build is a static site that has nothing behind
 * `/api`: it needs the address of the API, with HTTPS.
 */
function readApiBaseUrl(value: string | undefined, local: boolean): string | null {
  const address = (value?.trim() || (local ? '/api' : '')).replace(/\/+$/, '')
  return local || /^https:\/\/[^/\s]/i.test(address) ? address : null
}

/** `hostname` is the one the page was loaded from. */
export function readConfig(env: ImportMetaEnv, hostname: string): AppConfig {
  const issuer = env.VITE_OIDC_ISSUER?.trim()
  const clientId = env.VITE_OIDC_CLIENT_ID?.trim()

  return {
    oidc: issuer && clientId ? { issuer, clientId } : null,
    institutionName: env.VITE_INSTITUTION_NAME?.trim() || null,
    activeModules: [],
    apiBaseUrl: readApiBaseUrl(env.VITE_API_BASE_URL, env.DEV || LOCAL_HOSTS.includes(hostname)),
  }
}
