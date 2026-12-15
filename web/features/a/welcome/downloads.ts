/*
 * The applications of the platform and where to get them. A download is offered only when its address
 * is configured: the page never shows a button that leads nowhere. The addresses are read when the web
 * application is built (VITE_*), so nothing here can be a secret. The web needs none: it is this very
 * application, and its card leads to the sign-in.
 */

import { SIGN_IN_PATH } from '@/auth/signInPath'

export interface PublicSettings {
  VITE_ANDROID_APK_URL?: string
  VITE_ANDROID_VERSION?: string
  VITE_ANDROID_SHA256?: string
  VITE_DESKTOP_URL?: string
  VITE_DESKTOP_VERSION?: string
  VITE_DESKTOP_SHA256?: string
}

export type AppId = 'android' | 'desktop' | 'web'

export interface DownloadableApp {
  id: AppId
  name: string
  audience: string
  requirement: string
  /** What is true about it today. */
  note: string
  status: 'available' | 'unpublished'
  action?: { label: string; href: string }
  details: readonly (readonly [string, string])[]
}

export const STATUS_LABEL: Record<DownloadableApp['status'], string> = {
  available: 'Disponible',
  unpublished: 'Todavía sin publicar',
}

/** Invented addresses, to see the page as it looks when every download is published. Never real. */
export const SIMULATED_SETTINGS: PublicSettings = {
  VITE_ANDROID_APK_URL: 'https://descargas.example.org/mentorapredict.apk',
  VITE_ANDROID_VERSION: '0.1.0',
  VITE_ANDROID_SHA256: '9f2c1d7e4b8a63f05c1e9a7d2b4f6c8e0a3d5b7f9c1e3a5d7b9f1c3e5a7d9b1f',
  VITE_DESKTOP_URL: 'https://descargas.example.org/mentorapredict-setup.exe',
  VITE_DESKTOP_VERSION: '0.1.0',
  VITE_DESKTOP_SHA256: '3b7d9f1a5c8e2b4d6f0a1c3e5b7d9f2a4c6e8b0d1f3a5c7e9b2d4f6a8c0e1b3d',
}

/** Only secure addresses, or the computer itself while developing. */
export function safeAddress(value: string | undefined): string | undefined {
  const text = value?.trim()
  if (!text || !URL.canParse(text)) return undefined
  const { protocol, hostname } = new URL(text)
  return protocol === 'https:' || (protocol === 'http:' && hostname === 'localhost') ? text : undefined
}

/** The version and the checksum are shown only beside a file that can be downloaded. */
function fileDetails(address: string | undefined, version: string | undefined, checksum: string | undefined) {
  const details: [string, string][] = []
  if (address && version?.trim()) details.push(['Versión', version.trim()])
  if (address && checksum?.trim()) details.push(['SHA-256', checksum.trim()])
  return details
}

/** The three applications work the same: the same account, the same screens. */
const NOTE = 'Entre con la cuenta que le dio su institución y use las mismas funciones que en las otras aplicaciones.'

export function appsFrom(settings: PublicSettings): DownloadableApp[] {
  const apk = safeAddress(settings.VITE_ANDROID_APK_URL)
  const installer = safeAddress(settings.VITE_DESKTOP_URL)

  return [
    {
      id: 'android',
      name: 'Android',
      audience: 'Docentes, personal de la institución y familias',
      requirement: 'Android 8.0 o superior',
      note: NOTE,
      status: apk ? 'available' : 'unpublished',
      ...(apk && { action: { label: 'Descargar APK', href: apk } }),
      details: fileDetails(apk, settings.VITE_ANDROID_VERSION, settings.VITE_ANDROID_SHA256),
    },
    {
      id: 'desktop',
      name: 'Escritorio',
      audience: 'Secretaría y personal administrativo',
      requirement: 'Windows 10 o superior',
      note: NOTE,
      status: installer ? 'available' : 'unpublished',
      ...(installer && { action: { label: 'Descargar el instalador', href: installer } }),
      details: fileDetails(installer, settings.VITE_DESKTOP_VERSION, settings.VITE_DESKTOP_SHA256),
    },
    {
      id: 'web',
      name: 'Web',
      audience: 'Todas las personas, desde cualquier computador',
      requirement: 'Un navegador actualizado',
      note: NOTE,
      // Nothing to download: the web is this same application, so it is always available and leads to the sign-in.
      status: 'available',
      action: { label: 'Iniciar sesión', href: SIGN_IN_PATH },
      details: [],
    },
  ]
}
