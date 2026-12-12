/** What the desktop application (desktop/src/preload.ts) gives the web it shows. */
export interface DesktopBridge {
  /** Where the browser of the computer comes back after the page of a provider. */
  returnUri: string
  /** Opens the start of a redirect sign-in in that browser. */
  openSignIn(url: string): Promise<void>
}

declare global {
  interface Window {
    /** Only inside the desktop application. */
    mentoraDesktop?: DesktopBridge
  }
}
