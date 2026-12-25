import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  dismissInstallPrompt,
  initInstallPrompt,
  promptInstall,
  resetInstallPromptForTests,
  usePwaInstall,
  type InstallPromptEvent,
} from './install'

function promptEvent(outcome: 'accepted' | 'dismissed' = 'accepted') {
  const prompt = vi.fn(() => Promise.resolve())
  const event = new Event('beforeinstallprompt', { cancelable: true }) as InstallPromptEvent
  Object.assign(event, {
    prompt,
    userChoice: Promise.resolve({ outcome, platform: 'web' }),
  })
  return { event, prompt }
}

function standAlone(standalone: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: standalone && query === '(display-mode: standalone)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia,
  )
}

describe('install prompt', () => {
  beforeEach(() => {
    resetInstallPromptForTests()
  })

  afterEach(() => {
    resetInstallPromptForTests()
    vi.unstubAllGlobals()
    delete window.mentoraDesktop
  })

  it('stays hidden until the browser offers the install prompt', () => {
    const { result } = renderHook(() => usePwaInstall())
    expect(result.current).toEqual({ available: false, installed: false })
  })

  it('captures the browser event, installs from the click and hides afterwards', async () => {
    const { result } = renderHook(() => usePwaInstall())
    const { event, prompt } = promptEvent('accepted')

    act(() => {
      window.dispatchEvent(event)
    })

    expect(event.defaultPrevented).toBe(true)
    expect(result.current).toEqual({ available: true, installed: false })

    await act(async () => {
      expect(await promptInstall()).toBe('accepted')
    })
    expect(prompt).toHaveBeenCalledOnce()
    expect(result.current).toEqual({ available: false, installed: true })
    expect(await promptInstall()).toBe('unavailable')
  })

  it('does not offer the invitation again after the person declines it', async () => {
    const { result } = renderHook(() => usePwaInstall())
    const first = promptEvent('dismissed')
    act(() => {
      window.dispatchEvent(first.event)
    })
    await act(async () => {
      expect(await promptInstall()).toBe('dismissed')
    })
    expect(result.current).toEqual({ available: false, installed: false })

    act(() => {
      window.dispatchEvent(promptEvent().event)
    })
    expect(result.current.available).toBe(false)
  })

  it('hides the invitation when the person chooses "Ahora no"', () => {
    const { result } = renderHook(() => usePwaInstall())
    act(() => {
      window.dispatchEvent(promptEvent().event)
    })
    expect(result.current.available).toBe(true)

    act(() => dismissInstallPrompt())
    expect(result.current.available).toBe(false)

    act(() => {
      window.dispatchEvent(promptEvent().event)
    })
    expect(result.current.available).toBe(false)
  })

  it('marks the application as installed when the browser says so', () => {
    const { result } = renderHook(() => usePwaInstall())
    act(() => {
      window.dispatchEvent(promptEvent().event)
    })
    act(() => {
      window.dispatchEvent(new Event('appinstalled'))
    })

    expect(result.current).toEqual({ available: false, installed: true })
  })

  it('does not invite again when the application is already open as an installed window', () => {
    standAlone(true)
    const { result } = renderHook(() => usePwaInstall())

    expect(result.current).toEqual({ available: false, installed: true })
  })

  it('does nothing inside the desktop application, which already runs in its own window', () => {
    window.mentoraDesktop = { returnUri: 'mentorapredict://callback', openSignIn: vi.fn() }
    initInstallPrompt()
    const { result } = renderHook(() => usePwaInstall())
    const { event } = promptEvent()

    act(() => {
      window.dispatchEvent(event)
    })

    expect(event.defaultPrevented).toBe(false)
    expect(result.current).toEqual({ available: false, installed: false })
  })
})
