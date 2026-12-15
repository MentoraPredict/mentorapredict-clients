const momentFormat = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Guayaquil' })

/** An instant of the service in words, in the hour of Ecuador. */
export const formatMoment = (instant: string) => momentFormat.format(new Date(instant))
