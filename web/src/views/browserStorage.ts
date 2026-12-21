/** The browser storage, or nothing where it cannot be used (a blocked or absent `localStorage` only means that what is kept lasts until the page closes). */
export function browserStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}
