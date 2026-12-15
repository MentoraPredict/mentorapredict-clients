import { isPictureSource } from '@mentorapredict/core/identity/picture'
import { readImage } from '../identity/imageFile'

/** The longest side, in pixels, of a logo. The whole image is kept, with its proportion and its transparency. */
export const LOGO_SIDE = 256

export type LogoResult = { ok: true; logo: string } | { ok: false; failure: 'type' | 'size' | 'read' }

/** Turns the file that a person chose into a logo the form can keep: small, and not cropped. */
export async function readLogo(file: File): Promise<LogoResult> {
  const result = await readImage(file, { side: LOGO_SIDE, crop: false, transparent: true, accept: isPictureSource })
  return result.ok ? { ok: true, logo: result.image } : result
}
