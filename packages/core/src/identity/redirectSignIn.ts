import { withoutTrailing } from '../text'

/**
 * Sign-in on the page of a provider, through identity-service, with PKCE: the application keeps a
 * verifier, sends its hash when it opens the browser and shows the verifier to exchange the code.
 */

export interface RedirectSignInRequest {
  /** Identifier of a KEYCLOAK method of `GET /v1/login-methods`. */
  methodId: string
  client: 'WEB' | 'MOBILE'
  /** Where the browser comes back. The service compares it exactly with the ones it allows. */
  returnUri: string
  codeChallenge: string
}

/** base64url without padding, as PKCE asks. */
export const base64Url = (base64: string) => withoutTrailing(base64.replace(/\+/g, '-').replace(/\//g, '_'), '=')

/** 32 random bytes give a verifier of 43 characters, the shortest the standard allows. */
export const codeVerifierFrom = (random: Uint8Array) => base64Url(btoa(String.fromCharCode(...random)))

/** Address the browser opens. It carries no token and no password. */
export function redirectSignInUrl(baseUrl: string, { methodId, client, returnUri, codeChallenge }: RedirectSignInRequest): string {
  const query = Object.entries({ methodId, client, returnUri, codeChallenge })
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('&')
  return `${baseUrl}/v1/redirect-sign-ins?${query}`
}
