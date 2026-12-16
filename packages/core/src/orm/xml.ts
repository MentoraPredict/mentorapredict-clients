/**
 * A small XML reader and writer, enough for the text of a view. It has no dependency and does not use the
 * `DOMParser` of the browser, so it also works in tests and in the mobile application. It reads elements,
 * attributes, text, comments and the five entities; it does not read namespaces, `<!DOCTYPE>` or CDATA.
 * Every error says the line where it is, in Spanish, because a person writes this text by hand.
 */

export interface XmlElement {
  tag: string
  attrs: Record<string, string>
  children: XmlElement[]
  /** The text inside the element, without the one of its children. */
  text: string
  /** The line where the element opens, from 1. */
  line: number
}

export class XmlError extends Error {
  readonly line: number
  constructor(message: string, line: number) {
    super(`Línea ${line}: ${message}`)
    this.name = 'XmlError'
    this.line = line
  }
}

const NAME = /[A-Za-z_][\w.:-]*/y
const ENTITIES: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const MAX_DEPTH = 40

/** Reads a document with one root element. */
export function parseXml(source: string): XmlElement {
  const text = source.replace(/^\uFEFF/, '')
  let at = 0

  const lineOf = (index: number) => text.slice(0, index).split('\n').length
  const fail = (message: string, index = at): never => {
    throw new XmlError(message, lineOf(index))
  }

  const decode = (raw: string, index: number) =>
    raw.replace(/&([^;\s<&]*);?/g, (whole, name: string) => {
      if (!whole.endsWith(';')) return fail('hay un «&» suelto: escríbalo como «&amp;».', index)
      const code = /^#x([0-9a-fA-F]+)$/.exec(name)?.[1] ?? /^#(\d+)$/.exec(name)?.[1]
      if (code !== undefined) {
        const number = Number.parseInt(code, /^#x/.test(name) ? 16 : 10)
        return Number.isInteger(number) && number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : fail(`«&${name};» no es un carácter válido.`, index)
      }
      return ENTITIES[name] ?? fail(`«&${name};» no se conoce. Solo se aceptan &amp; &lt; &gt; &quot; y &apos;.`, index)
    })

  const skipSpace = () => {
    while (at < text.length && /\s/.test(text.charAt(at))) at += 1
  }

  /** Skips spaces, comments and the `<?xml … ?>` line, which carry nothing. */
  const skipMisc = () => {
    for (;;) {
      skipSpace()
      if (text.startsWith('<!--', at)) {
        const end = text.indexOf('-->', at + 4)
        if (end < 0) fail('el comentario no se cierra con «-->».')
        at = end + 3
      } else if (text.startsWith('<?', at)) {
        const end = text.indexOf('?>', at + 2)
        if (end < 0) fail('la declaración no se cierra con «?>».')
        at = end + 2
      } else return
    }
  }

  const readName = (what: string) => {
    NAME.lastIndex = at
    const found = NAME.exec(text)
    if (!found) return fail(`se esperaba ${what}.`)
    at += found[0].length
    return found[0]
  }

  /** One `name="value"` of a tag. `start` is where the tag opens. */
  function readAttribute(element: XmlElement, start: number) {
    const { tag } = element
    if (at >= text.length) fail(`la etiqueta «<${tag}>» no termina.`, start)
    const name = readName(`un atributo de «<${tag}>» o «>»`)
    skipSpace()
    if (text.charAt(at) !== '=') fail(`al atributo «${name}» le falta «=» y su valor entre comillas.`)
    at += 1
    skipSpace()
    const quote = text.charAt(at)
    if (quote !== '"' && quote !== "'") fail(`el valor de «${name}» debe ir entre comillas.`)
    const end = text.indexOf(quote, at + 1)
    if (end < 0) fail(`el valor de «${name}» no se cierra con comillas.`)
    if (name in element.attrs) fail(`el atributo «${name}» está repetido en «<${tag}>».`)
    const raw = text.slice(at + 1, end)
    if (raw.includes('<')) fail(`el valor de «${name}» no puede tener «<»: escríbalo como «&lt;».`, at)
    element.attrs[name] = decode(raw, at)
    at = end + 1
  }

  /** The attributes, up to the end of the opening tag. `false` when the tag closes itself. */
  function readAttributes(element: XmlElement, start: number): boolean {
    for (;;) {
      skipSpace()
      if (text.startsWith('/>', at)) {
        at += 2
        return false
      }
      if (text.charAt(at) === '>') {
        at += 1
        return true
      }
      readAttribute(element, start)
    }
  }

  function readClosing(tag: string, start: number) {
    const closing = at
    at += 2
    const name = readName('el nombre de la etiqueta que se cierra')
    skipSpace()
    if (text.charAt(at) !== '>') fail(`«</${name}» debe terminar con «>».`)
    at += 1
    if (name !== tag) fail(`se cierra «</${name}>», pero lo abierto es «<${tag}>» (línea ${lineOf(start)}).`, closing)
  }

  function readText(pieces: string[]) {
    const next = text.indexOf('<', at)
    const end = next < 0 ? text.length : next
    pieces.push(decode(text.slice(at, end), at))
    at = end
  }

  /** What an element holds, up to its closing tag. */
  function readContent(element: XmlElement, start: number, depth: number) {
    const pieces: string[] = []
    while (!text.startsWith('</', at)) {
      if (at >= text.length) fail(`falta cerrar «<${element.tag}>», que se abrió aquí.`, start)
      if (text.startsWith('<!--', at)) skipMisc()
      else if (text.startsWith('<![CDATA[', at)) fail('no se admite CDATA: escriba el texto con «&lt;» y «&amp;».')
      else if (text.startsWith('<', at)) element.children.push(readElement(depth + 1))
      else readText(pieces)
    }
    readClosing(element.tag, start)
    element.text = pieces.join('').trim()
  }

  function readElement(depth: number): XmlElement {
    if (depth > MAX_DEPTH) fail('hay demasiados niveles uno dentro de otro.')
    const start = at
    at += 1 // <
    const tag = readName('el nombre de la etiqueta')
    const element: XmlElement = { tag, attrs: {}, children: [], text: '', line: lineOf(start) }
    if (readAttributes(element, start)) readContent(element, start, depth)
    return element
  }

  skipMisc()
  if (at >= text.length) fail('el texto está vacío: falta la etiqueta principal.')
  if (text.charAt(at) !== '<') fail('el texto debe empezar con una etiqueta, como «<view>».')
  if (text.startsWith('<!', at)) fail('no se admite «<!DOCTYPE>» ni otras declaraciones.')
  const root = readElement(0)
  skipMisc()
  if (at < text.length) fail('después de la etiqueta principal no puede haber nada más.')
  return root
}

const escapeText = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escapeAttribute = (value: string) => escapeText(value).replace(/"/g, '&quot;').replace(/\n/g, '&#10;').replace(/\r/g, '&#13;').replace(/\t/g, '&#9;')

/** Writes an element with two spaces of indentation per level, so that a person can read and edit it. */
export function toXml(element: XmlElement, level = 0): string {
  const pad = '  '.repeat(level)
  const attrs = Object.entries(element.attrs)
    .map(([name, value]) => ` ${name}="${escapeAttribute(value)}"`)
    .join('')
  if (element.children.length === 0) {
    return element.text ? `${pad}<${element.tag}${attrs}>${escapeText(element.text)}</${element.tag}>` : `${pad}<${element.tag}${attrs}/>`
  }
  const inside = element.children.map((child) => toXml(child, level + 1)).join('\n')
  return `${pad}<${element.tag}${attrs}>\n${inside}\n${pad}</${element.tag}>`
}
