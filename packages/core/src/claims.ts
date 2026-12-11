/** Claims of the access token that the interface reads. See access-token-v1.schema.json. */
export interface AccessClaims {
  sub: string
  roles: string[]
  tid?: string
  idp?: string
  acr?: string
  /** Only to show who is signed in: not every issuer sends them. */
  name?: string
  picture?: string
}

const optionalText = (value: unknown) =>
  typeof value === 'string' && value !== '' ? value : undefined

/** A photo is only loaded over an encrypted connection. */
const secureAddress = (value: unknown) => {
  const text = optionalText(value)
  return text?.startsWith('https://') ? text : undefined
}

/**
 * Reads the payload to decide what to show. It does NOT validate the token: signature, issuer,
 * audience and expiry are checked by the server, which is the only one that authorizes.
 */
export function readAccessClaims(accessToken: string): AccessClaims {
  const payload = accessToken.split('.')[1]
  if (!payload) throw new Error('The access token is not a JWT.')

  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
  const data = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>

  const sub = optionalText(data.sub)
  if (!sub) throw new Error('The access token has no subject.')

  return {
    sub,
    roles: Array.isArray(data.roles)
      ? data.roles.filter((role): role is string => typeof role === 'string')
      : [],
    tid: optionalText(data.tid),
    idp: optionalText(data.idp),
    acr: optionalText(data.acr),
    name: optionalText(data.name),
    picture: secureAddress(data.picture),
  }
}
