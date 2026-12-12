import { messages } from '@/i18n/es-EC'

function LogoMark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <circle cx="24" cy="8" r="6" className="fill-logo-teal" />
      <path d="M5 42V16l19 13 19-13v26h-7V29l-12 8-12-8v13z" className="fill-logo-navy" />
    </svg>
  )
}

/** SVG and text instead of an image, so there is nothing extra to download. */
export function Logo({ compact = false, size = 'size-8' }: { compact?: boolean; size?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark className={size} />
      <span className={`text-lg font-bold text-logo-navy ${compact ? 'sr-only sm:not-sr-only' : ''}`}>
        {messages.appName}
      </span>
    </span>
  )
}
