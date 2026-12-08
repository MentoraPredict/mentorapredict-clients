/** Where the web is published, without a final slash: empty at the root of a site. */
export const basePath = import.meta.env.BASE_URL.replace(/\/+$/, '')

/** The path inside the application of a path of the browser. */
export function appPath(pathname: string, base: string = basePath): string {
  if (base && (pathname === base || pathname.startsWith(`${base}/`))) return pathname.slice(base.length) || '/'
  return pathname
}
