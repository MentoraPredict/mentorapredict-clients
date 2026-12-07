/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_OIDC_ISSUER?: string
  readonly VITE_OIDC_CLIENT_ID?: string
  readonly VITE_INSTITUTION_NAME?: string
  readonly VITE_API_BASE_URL?: string
  /** Development only: see src/dev/demo.ts. */
  readonly VITE_DEMO?: string
}
