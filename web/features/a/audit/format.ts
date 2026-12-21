import { addDays } from '@mentorapredict/core/tenant/periods'

const momentFormat = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Guayaquil' })

/** An instant of the service in words, in the hour of Ecuador. */
export const formatMoment = (instant: string) => momentFormat.format(new Date(instant))

/** The start of a day of Ecuador (UTC-5, with no daylight saving time), as the instant that the service takes. */
export const dayStart = (day: string) => new Date(`${day}T00:00:00-05:00`).toISOString()

/** "Until" is exclusive, so the last day that the person chose is included by asking until the start of the next one. */
export const dayAfter = (day: string) => dayStart(addDays(day, 1))

/** What a `datetime-local` field gives, read in the hour of Ecuador, as the instant that the service takes. */
export const instantOf = (value: string) => new Date(`${value}:00-05:00`).toISOString()
