/**
 * The window asks `app://localhost/api/...` and this process asks identity-service. So the service
 * needs no CORS for the application, and the refresh token never reaches the window: it arrives in
 * a cookie that is kept and sent from here.
 */

const COOKIE = 'mentora_refresh'

/** Headers of the window that mean nothing, or something else, to the server. */
const NOT_FORWARDED = ['accept-encoding', 'connection', 'content-length', 'cookie', 'host', 'origin', 'referer']

export interface TokenStore {
  read(): string | null
  write(token: string): void
  clear(): void
}

function keepSession(cookies: string[], store: TokenStore) {
  for (const cookie of cookies) {
    if (!cookie.startsWith(`${COOKIE}=`)) continue
    const value = cookie.slice(COOKIE.length + 1).split(';', 1)[0] ?? ''
    if (value === '' || /;\s*max-age=0\s*(;|$)/i.test(cookie)) store.clear()
    else store.write(value)
  }
}

/** What goes to the server: without what is of the browser, and with the cookie this process keeps. */
function forwardedHeaders(request: Request, path: string, store: TokenStore): Headers {
  const headers = new Headers(request.headers)
  for (const name of [...headers.keys()]) {
    if (NOT_FORWARDED.includes(name) || name.startsWith('sec-')) headers.delete(name)
  }
  // The same routes a browser would send the cookie to.
  const token = path === '/v1/sessions' || path.startsWith('/v1/sessions/') ? store.read() : null
  if (token !== null) headers.set('cookie', `${COOKIE}=${token}`)
  return headers
}

/** What goes back to the screen. */
function relayed(answer: Response): Response {
  const headers = new Headers(answer.headers)
  // The body arrives already decompressed, and the cookie stays here.
  for (const name of ['content-encoding', 'content-length', 'set-cookie', 'transfer-encoding']) headers.delete(name)
  const empty = [204, 205, 304].includes(answer.status)
  return new Response(empty ? null : answer.body, { status: answer.status, headers })
}

/** `apiUrl` has no final slash. */
export function createApiForwarder(apiUrl: string, store: TokenStore, fetcher: typeof fetch = fetch) {
  return async function forward(request: Request): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname.slice('/api'.length)
    const headers = forwardedHeaders(request, path, store)

    const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
    let answer: Response
    try {
      answer = await fetcher(`${apiUrl}${path}${url.search}`, {
        method: request.method,
        headers,
        body: hasBody ? await request.arrayBuffer() : undefined,
        redirect: 'error',
        signal: request.signal,
      })
    } catch {
      return new Response(null, { status: 503 })
    }

    keepSession(answer.headers.getSetCookie(), store)
    return relayed(answer)
  }
}
