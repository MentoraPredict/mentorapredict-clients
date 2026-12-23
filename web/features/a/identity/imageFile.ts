const TYPES = ['image/png', 'image/jpeg', 'image/webp']
/** The biggest file that is accepted. It is scaled down anyway, but there is no reason to read a huge one. */
export const MAX_BYTES = 5 * 1024 * 1024

export type ImageFailure = 'type' | 'size' | 'read'
export type ImageResult = { ok: true; image: string } | { ok: false; failure: ImageFailure }

export interface ImageOptions {
  /** The side, in pixels, of the square where the image fits. */
  side: number
  /** `true` keeps the centre as a square; `false` keeps the whole image and its proportion. */
  crop: boolean
  /** `true` keeps the transparency (PNG); `false` flattens on white and saves a smaller JPEG. */
  transparent: boolean
  /** Says whether the result is small enough for the service. */
  accept: (image: string) => boolean
}

export const IMAGE_FAILURES: Record<ImageFailure, string> = {
  type: 'Elija una imagen PNG, JPG o WebP.',
  size: 'La imagen es demasiado grande. Elija una de menos de 5 MB.',
  read: 'No se pudo leer la imagen. Pruebe con otra.',
}

const readAsDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('The file could not be read', { cause: reader.error }))
    reader.readAsDataURL(file)
  })

/** The image scaled to the options. `null` when the browser cannot draw it. */
async function scaled(file: File, { side, crop, transparent }: ImageOptions): Promise<string | null> {
  if (typeof createImageBitmap !== 'function') return null
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) return null
    if (crop) {
      canvas.width = side
      canvas.height = side
    } else {
      const ratio = Math.min(1, side / bitmap.width, side / bitmap.height)
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
    }
    if (!transparent) {
      // A transparent PNG would turn black as a JPEG.
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    if (crop) {
      const edge = Math.min(bitmap.width, bitmap.height)
      context.drawImage(bitmap, (bitmap.width - edge) / 2, (bitmap.height - edge) / 2, edge, edge, 0, 0, side, side)
    } else {
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    }
    return transparent ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.85)
  } finally {
    bitmap.close()
  }
}

/**
 * Turns the file that a person chose into an image the form can keep: small, so that it weighs a few kilobytes
 * and not megabytes. If the browser cannot scale it, the image goes as it is.
 */
export async function readImage(file: File, options: ImageOptions): Promise<ImageResult> {
  if (!TYPES.includes(file.type)) return { ok: false, failure: 'type' }
  if (file.size > MAX_BYTES) return { ok: false, failure: 'size' }
  try {
    const image = (await scaled(file, options)) ?? (await readAsDataUrl(file))
    return options.accept(image) ? { ok: true, image } : { ok: false, failure: 'size' }
  } catch {
    return { ok: false, failure: 'read' }
  }
}
