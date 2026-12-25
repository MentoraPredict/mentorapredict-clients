import { basePath } from '@/config/basePath'

export const serviceWorkerUrl = (base = basePath) => `${base}/sw.js`
export const serviceWorkerScope = (base = basePath) => `${base}/`

/**
 * Registers the service worker that keeps the interface available offline. The desktop build
 * already starts from local files and skips it.
 */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || window.mentoraDesktop !== undefined) return
  if (!('serviceWorker' in navigator)) return
  void navigator.serviceWorker
    .register(serviceWorkerUrl(), { scope: serviceWorkerScope() })
    .catch(() => undefined)
}
