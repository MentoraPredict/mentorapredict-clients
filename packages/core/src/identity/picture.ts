/**
 * Where the photo of a person can come from: an https address, or a small image that the web already
 * scaled (`data:image/...;base64,`). PROPOSAL: identity-service has no photos yet. When there is a place to
 * store files, the web will send the image there and the service will keep only the address.
 */
const SOURCE = /^(?:https:\/\/[^/\s]\S*|data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2})$/i

/** The most characters of a photo. A 256 px square as JPEG takes about 30 000, so this is a wide margin. */
export const MAX_PICTURE_LENGTH = 200_000

export const isPictureSource = (value: string) => value.length <= MAX_PICTURE_LENGTH && SOURCE.test(value)
