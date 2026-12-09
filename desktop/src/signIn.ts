/**
 * The page of Keycloak opens in the browser of the computer, never inside the application
 * (DOC-UXD-04, section 5), and comes back through the scheme the installed application registers.
 */

export const APP_ORIGIN = 'app://localhost'
export const LINK_SCHEME = 'mentorapredict'

/** Address the browser opens. The window can only ask for the start of a redirect sign-in. */
export function providerUrl(apiUrl: string, url: unknown): string | null {
  return typeof url === 'string' && url.startsWith('/api/v1/redirect-sign-ins?')
    ? `${apiUrl}${url.slice('/api'.length)}`
    : null
}

/** The link a second start of the application was given, if any. */
export const findLink = (argv: readonly string[]) => argv.find((argument) => argument.startsWith(`${LINK_SCHEME}:`))

/** Page of the window for `mentorapredict://callback?...`. Anyone can open such a link: only the
 * code or the error pass, and the code is useless without the verifier the window keeps. */
export function callbackPage(link: string): string | null {
  const url = URL.parse(link)
  if (url?.protocol !== `${LINK_SCHEME}:` || url.host !== 'callback') return null
  const kept = new URLSearchParams()
  for (const name of ['code', 'error']) {
    const value = url.searchParams.get(name)
    if (value !== null) kept.set(name, value)
  }
  return `${APP_ORIGIN}/callback?${kept}`
}
