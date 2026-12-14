/**
 * A light check of the Java that a person writes in a server action. The browser cannot compile Java, and the
 * service that will run the actions does not exist yet, so this only catches what is surely wrong and cheap to see:
 * text that is empty, comments or strings that are never closed, and brackets that do not match. Everything else is
 * left to the compiler of the service that runs the code.
 */

const OPENERS: Readonly<Record<string, string>> = { '(': ')', '[': ']', '{': '}' }
const CLOSERS = new Set(Object.values(OPENERS))

/** Where the reading is, and what it found so far. */
interface Scan {
  source: string
  at: number
  line: number
  /** Whether there is something besides comments and spaces. */
  code: boolean
  errors: string[]
  open: { char: string; line: number }[]
}

function skipLineComment(scan: Scan) {
  while (scan.at < scan.source.length && scan.source[scan.at] !== '\n') scan.at += 1
}

function skipBlockComment(scan: Scan) {
  const end = scan.source.indexOf('*/', scan.at + 2)
  if (end < 0) scan.errors.push(`Línea ${scan.line}: el comentario «/*» no se cierra con «*/».`)
  const stop = end < 0 ? scan.source.length : end + 2
  scan.line += scan.source.slice(scan.at, stop).split('\n').length - 1
  scan.at = stop
}

/** A string or a character: it ends on the same line. */
function readQuoted(scan: Scan, quote: string) {
  scan.code = true
  scan.at += 1
  while (scan.at < scan.source.length && scan.source[scan.at] !== '\n') {
    if (scan.source[scan.at] === quote) {
      scan.at += 1
      return
    }
    scan.at += scan.source[scan.at] === '\\' ? 2 : 1
  }
  scan.errors.push(`Línea ${scan.line}: falta cerrar las comillas ${quote === '"' ? '«"»' : "«'»"}.`)
}

function matchBracket(scan: Scan, char: string) {
  if (char in OPENERS) {
    scan.open.push({ char, line: scan.line })
    return
  }
  if (!CLOSERS.has(char)) return
  const last = scan.open.pop()
  if (!last) {
    const opener = Object.keys(OPENERS).find((key) => OPENERS[key] === char) ?? ''
    scan.errors.push(`Línea ${scan.line}: «${char}» no tiene su «${opener}».`)
  } else if (OPENERS[last.char] !== char) {
    scan.errors.push(`Línea ${scan.line}: «${char}» no cierra a «${last.char}» de la línea ${last.line}.`)
  }
}

function step(scan: Scan) {
  const char = scan.source[scan.at] ?? ''
  const pair = char + (scan.source[scan.at + 1] ?? '')
  if (char === '\n') {
    scan.line += 1
    scan.at += 1
  } else if (pair === '//') skipLineComment(scan)
  else if (pair === '/*') skipBlockComment(scan)
  else if (char === '"' || char === "'") readQuoted(scan, char)
  else {
    matchBracket(scan, char)
    if (!/\s/.test(char)) scan.code = true
    scan.at += 1
  }
}

/** The mistakes of a text of Java, each with its line, or none when it passes the check. */
export function checkJava(source: string): string[] {
  const scan: Scan = { source, at: 0, line: 1, code: false, errors: [], open: [] }
  while (scan.at < source.length) step(scan)
  const { errors, open, code } = scan
  for (const item of open) errors.push(`Línea ${item.line}: falta cerrar «${item.char}» con «${OPENERS[item.char] ?? ''}».`)
  if (!code) errors.unshift('Escriba el código de la acción: solo hay comentarios o está vacío.')
  return errors
}
