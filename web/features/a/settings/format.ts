const dayFormat = new Intl.DateTimeFormat('es-EC', { dateStyle: 'long', timeZone: 'UTC' })
const instantFormat = new Intl.DateTimeFormat('es-EC', { dateStyle: 'long', timeZone: 'America/Guayaquil' })

/** A day of the service (YYYY-MM-DD) in words. It has no hour, so no time zone moves it. */
export const formatDay = (day: string) => dayFormat.format(new Date(`${day}T00:00:00Z`))

/** An instant of the service in words, in the day of Ecuador. */
export const formatInstant = (instant: string) => instantFormat.format(new Date(instant))

/** "3 periodos" or "1 periodo". */
export const periodsText = (count: number) => `${count} ${count === 1 ? 'periodo' : 'periodos'}`
