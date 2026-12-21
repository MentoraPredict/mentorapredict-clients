import { isPictureSource } from '@mentorapredict/core/identity/picture'
import { MAX_BYTES, readImage } from '../identity/imageFile'

export { MAX_BYTES }
/** The side, in pixels, of the square that is kept. It is enough for the circle of the screen. */
export const SIDE = 256

export type PhotoResult = { ok: true; picture: string } | { ok: false; failure: 'type' | 'size' | 'read' }

/**
 * Turns the file that a person chose into a photo the form can keep: a square of `SIDE` pixels, so that it
 * weighs a few kilobytes and not megabytes. If the browser cannot scale it, the image goes as it is.
 */
export async function readPhoto(file: File): Promise<PhotoResult> {
  const result = await readImage(file, { side: SIDE, crop: true, transparent: false, accept: isPictureSource })
  return result.ok ? { ok: true, picture: result.image } : result
}
