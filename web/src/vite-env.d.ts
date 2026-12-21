/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_INSTITUTION_NAME?: string
  readonly VITE_API_BASE_URL?: string
  /** Development only: see src/dev/demo.ts. */
  readonly VITE_DEMO?: string
  /** Downloads of the public page (/welcome): offered only when they are set. */
  readonly VITE_ANDROID_APK_URL?: string
  readonly VITE_ANDROID_VERSION?: string
  readonly VITE_ANDROID_SHA256?: string
  readonly VITE_DESKTOP_URL?: string
  readonly VITE_DESKTOP_VERSION?: string
  readonly VITE_DESKTOP_SHA256?: string
}
