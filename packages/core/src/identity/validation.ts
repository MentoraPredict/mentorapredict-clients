const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const isUuid = (value: string) => UUID.test(value)

/** Only to catch typing mistakes. The server validates. */
export const isEmail = (value: string) => value.length <= 254 && EMAIL.test(value)
