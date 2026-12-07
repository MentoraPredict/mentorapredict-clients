import { SECTIONS } from '@/navigation/catalog'

/** Whether some application of the web that needs this module already has a screen. */
export const hasScreens = (code: string) => SECTIONS.some((section) => section.requiresModule === code && section.page)
