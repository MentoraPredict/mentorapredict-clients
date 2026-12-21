import { messages } from '@/i18n/es-EC'

/** The greeting of the home page for an hour of the day (0 to 23). */
export function greetingFor(hour: number): string {
  if (hour < 12) return messages.home.greeting.morning
  if (hour < 19) return messages.home.greeting.afternoon
  return messages.home.greeting.evening
}
