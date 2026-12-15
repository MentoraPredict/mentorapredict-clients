import { X } from 'lucide-react'
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

export interface ToastOptions {
  message: string
  /** A way back, such as "Deshacer". It must really undo what the message says. */
  action?: { label: string; run: () => void }
}

interface Toast extends ToastOptions {
  id: number
}

const MAX = 3
const SECONDS = 6

const ToastContext = createContext<((options: ToastOptions) => void) | null>(null)

/** Shows a brief notice of something that went well and does not need an answer. */
export function useToast() {
  const show = use(ToastContext)
  if (!show) throw new Error('useToast needs a ToastProvider')
  return show
}

function ToastItem({ toast, onClose }: { toast: Toast; onClose: (id: number) => void }) {
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused) return
    const timer = setTimeout(() => onClose(toast.id), SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [paused, onClose, toast.id])

  return (
    <div
      className="pointer-events-auto flex items-center gap-3 rounded-card border border-line bg-ink py-1 pr-1 pl-4 text-sm text-white shadow-lg"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="py-2">{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          className="min-h-11 rounded-control px-3 font-semibold underline hover:bg-white/15"
          onClick={() => {
            toast.action?.run()
            onClose(toast.id)
          }}
        >
          {toast.action.label}
        </button>
      )}
      <button type="button" aria-label="Cerrar el aviso" className="flex size-11 items-center justify-center rounded-control hover:bg-white/15" onClick={() => onClose(toast.id)}>
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}

/**
 * Keeps the notices of the application. They are read aloud without taking the focus, there are at
 * most three at a time, and each one waits while the person has the pointer or the focus on it.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const next = useRef(0)

  const close = useCallback((id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)), [])
  const show = useCallback((options: ToastOptions) => {
    next.current += 1
    const toast = { ...options, id: next.current }
    setToasts((current) => [...current, toast].slice(-MAX))
  }, [])

  return (
    <ToastContext value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-20 left-4 z-40 flex max-w-[calc(100vw-2rem)] flex-col gap-2 lg:bottom-4">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={close} />
        ))}
      </div>
    </ToastContext>
  )
}
