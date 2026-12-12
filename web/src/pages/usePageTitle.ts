import { useEffect } from 'react'
import { messages } from '@/i18n/es-EC'

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · ${messages.appName}`
  }, [title])
}
