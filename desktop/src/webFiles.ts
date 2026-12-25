import { readFile } from 'node:fs/promises'
import { extname, isAbsolute, join, relative } from 'node:path'

const TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

/** Only the files of the application and, through them, only its own address. React writes style
 * attributes, hence 'unsafe-inline' for styles. */
const POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const notFound = () => new Response(null, { status: 404 })

/** A file of the compiled web. Addresses without an extension are screens: they get index.html. */
export async function serveWeb(root: string, pathname: string): Promise<Response> {
  let path: string
  try {
    path = decodeURIComponent(pathname)
  } catch {
    return notFound()
  }
  const file = extname(path) ? join(root, path) : join(root, 'index.html')
  const inside = relative(root, file)
  if (inside.startsWith('..') || isAbsolute(inside)) return notFound()

  try {
    return new Response(new Uint8Array(await readFile(file)), {
      headers: {
        'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
        'content-security-policy': POLICY,
        'x-content-type-options': 'nosniff',
      },
    })
  } catch {
    return notFound()
  }
}
