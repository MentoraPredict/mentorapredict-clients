/** An instant of a service in words, in the hour of Ecuador. */
export const formatMoment = (instant: string) =>
  new Date(instant).toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Guayaquil' })
