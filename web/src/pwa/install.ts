import { useSyncExternalStore } from 'react'

/** The event Chromium fires when the web can be installed and shows its own prompt. */
export interface InstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export interface PwaInstallState {
  available: boolean
  installed: boolean
}

type Listener = () => void

let promptEvent: InstallPromptEvent | null = null
let installed = false
let dismissed = false
let listening = false
let snapshot: PwaInstallState = { available: false, installed: false }
const listeners = new Set<Listener>()

function publish() {
  snapshot = {
    available: promptEvent !== null && !installed && !dismissed,
    installed,
  }
  for (const listener of listeners) listener()
}

function isStandalone() {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function onBeforeInstall(event: Event) {
  // Without this the browser shows its own mini prompt instead of letting the application ask.
  event.preventDefault()
  promptEvent = event as InstallPromptEvent
  publish()
}

function onInstalled() {
  installed = true
  promptEvent = null
  publish()
}

/**
 * Starts listening before React mounts, so an event fired early is not lost. The desktop
 * application already runs from its own window and never offers to install a second one.
 */
export function initInstallPrompt() {
  if (listening || typeof window === 'undefined' || window.mentoraDesktop !== undefined) return
  listening = true
  installed = isStandalone()
  window.addEventListener('beforeinstallprompt', onBeforeInstall)
  window.addEventListener('appinstalled', onInstalled)
  publish()
}

function subscribe(listener: Listener) {
  initInstallPrompt()
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const getSnapshot = () => snapshot

/** Whether this browser can install the web right now. */
export function usePwaInstall() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

/** Asks the browser to show its install dialog. It must be called from a click. */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const event = promptEvent
  if (!event) return 'unavailable'
  promptEvent = null
  publish()
  try {
    await event.prompt()
    const choice = await event.userChoice
    if (choice.outcome === 'accepted') {
      installed = true
    } else {
      dismissed = true
    }
    publish()
    return choice.outcome
  } catch {
    return 'unavailable'
  }
}

/** The person declined the invitation; it stays hidden until the next visit. */
export function dismissInstallPrompt() {
  dismissed = true
  publish()
}

/** Leaves the module as if the page had just opened. Only tests call it. */
export function resetInstallPromptForTests() {
  window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  window.removeEventListener('appinstalled', onInstalled)
  promptEvent = null
  installed = false
  dismissed = false
  listening = false
  snapshot = { available: false, installed: false }
  for (const listener of listeners) listener()
}
