/** The parts of the name of a person, as the forms of accounts ask for them. */
export interface NameParts {
  firstName: string
  secondName?: string
  surname: string
}

/**
 * The full name, with the parts that exist separated by one space. The server stores the parts, and
 * `name` of a user is always this.
 */
export const joinName = ({ firstName, secondName, surname }: NameParts) =>
  [firstName, secondName, surname]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ')

/**
 * Splits a full name when the server did not send the parts: the first word is the first name and the
 * rest is the surname. A name cannot be split better than that without asking the person, so a screen
 * that edits the parts shows them as they are and lets the administrator correct them.
 */
export function splitName(name: string): NameParts {
  const [firstName = '', ...rest] = name.trim().split(/\s+/)
  return { firstName, surname: rest.join(' ') }
}
