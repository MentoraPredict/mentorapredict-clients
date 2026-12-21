/**
 * A light check of the Java that a person writes in a server action. The browser cannot compile Java, and the
 * service that will run the actions does not exist yet, so this only catches what is surely wrong and cheap to see:
 * text that is empty, comments or strings that are never closed, and brackets that do not match. Everything else is
 * left to the compiler of the service that runs the code.
 */

const OPENERS: Readonly<Record<string, string>> = { '(': ')', '[': ']', '{': '}' }
const CLOSERS = new Set(Object.values(OPENERS))

/** The mistakes of a text of Java, each with its line, or none when it passes the check. */
export function checkJava(source: string): string[] {
  const errors: string[] = []
  const open: { char: string; line: number }[] = []
  let line = 1
  let code = false
  let i = 0
  while (i < source.length) {
    const char = source[i] ?? ''
    const next = source[i + 1]
    if (char === '\n') {
      line += 1
      i += 1
    } else if (char === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') i += 1
    } else if (char === '/' && next === '*') {
      const start = line
      i += 2
      let closed = false
      while (i < source.length) {
        if (source[i] === '*' && source[i + 1] === '/') {
          closed = true
          i += 2
          break
        }
        if (source[i] === '\n') line += 1
        i += 1
      }
      if (!closed) errors.push(`Línea ${start}: el comentario «/*» no se cierra con «*/».`)
    } else if (char === '"' || char === "'") {
      code = true
      const start = line
      let closed = false
      i += 1
      while (i < source.length && source[i] !== '\n') {
        if (source[i] === '\\') i += 1
        else if (source[i] === char) {
          closed = true
          i += 1
          break
        }
        i += 1
      }
      if (!closed) errors.push(`Línea ${start}: falta cerrar las comillas ${char === '"' ? '«"»' : "«'»"}.`)
    } else {
      if (char in OPENERS) open.push({ char, line })
      else if (CLOSERS.has(char)) {
        const last = open.pop()
        if (!last) errors.push(`Línea ${line}: «${char}» no tiene su «${Object.keys(OPENERS).find((key) => OPENERS[key] === char) ?? ''}».`)
        else if (OPENERS[last.char] !== char) errors.push(`Línea ${line}: «${char}» no cierra a «${last.char}» de la línea ${last.line}.`)
      }
      if (!/\s/.test(char)) code = true
      i += 1
    }
  }
  for (const item of open) errors.push(`Línea ${item.line}: falta cerrar «${item.char}» con «${OPENERS[item.char] ?? ''}».`)
  if (!code) errors.unshift('Escriba el código de la acción: solo hay comentarios o está vacío.')
  return errors
}
