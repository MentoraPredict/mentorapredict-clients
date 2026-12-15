import { describe, expect, it } from 'vitest'
import { parseXml, toXml, XmlError, type XmlElement } from './xml'

/** The line numbers are for the messages; two documents with the same content are equal whatever their lines. */
const withoutLines = (element: XmlElement): unknown => ({ ...element, line: 0, children: element.children.map(withoutLines) })

describe('reading XML', () => {
  it('reads elements, attributes with either quote, text, entities, comments and the declaration', () => {
    const root = parseXml(`<?xml version="1.0"?>
<!-- a comment -->
<a x="1" y='2 &amp; 3'><b/> hola &lt;tú&gt; <c>t</c></a>`)
    expect(root.tag).toBe('a')
    expect(root.attrs).toEqual({ x: '1', y: '2 & 3' })
    expect(root.children.map((child) => child.tag)).toEqual(['b', 'c'])
    expect(root.text).toBe('hola <tú>')
    expect(root.children[1]?.text).toBe('t')
  })

  it('reads numeric entities, a byte order mark and comments inside an element', () => {
    const root = parseXml('﻿<a v="&#65;&#x42;"><!-- nada --><b/></a>')
    expect(root.attrs.v).toBe('AB')
    expect(root.children).toHaveLength(1)
  })

  it('says the line of each element', () => {
    const root = parseXml('<a>\n  <b/>\n  <c>\n    <d/>\n  </c>\n</a>')
    expect(root.line).toBe(1)
    expect(root.children.map((child) => child.line)).toEqual([2, 3])
    expect(root.children[1]?.children[0]?.line).toBe(4)
  })

  it.each([
    ['', 'el texto está vacío'],
    ['hola', 'debe empezar con una etiqueta'],
    ['<a>', 'falta cerrar «<a>»'],
    ['<a', 'la etiqueta «<a>» no termina'],
    ['<a x=1/>', 'debe ir entre comillas'],
    ['<a x/>', 'le falta «=»'],
    ['<a x="1/>', 'no se cierra con comillas'],
    ['<a x="1" x="2"/>', 'está repetido'],
    ['<a x="<"/>', 'no puede tener «<»'],
    ['<a>&foo;</a>', '«&foo;» no se conoce'],
    ['<a>&#0;</a>', 'no es un carácter válido'],
    ['<a>1 & 2</a>', 'hay un «&» suelto'],
    ['<a/><b/>', 'no puede haber nada más'],
    ['<!DOCTYPE a><a/>', 'no se admite «<!DOCTYPE>»'],
    ['<a><![CDATA[x]]></a>', 'no se admite CDATA'],
    ['<!-- sin cerrar <a/>', 'el comentario no se cierra'],
    ['<?xml <a/>', 'la declaración no se cierra'],
    ['<a></b>', 'se cierra «</b>», pero lo abierto es «<a>»'],
    ['<a></a x>', 'debe terminar con «>»'],
  ])('refuses %j and says why', (text, message) => {
    expect(() => parseXml(text)).toThrow(XmlError)
    expect(() => parseXml(text)).toThrow(message)
  })

  it('puts the line of the mistake first', () => {
    expect(() => parseXml('<a>\n  <b>\n</a>')).toThrow(/^Línea 3: se cierra «<\/a>», pero lo abierto es «<b>» \(línea 2\)\.$/)
    expect(() => parseXml('<a>\n\n  <b x=1/>\n</a>')).toThrow(/^Línea 3:/)
  })

  it('refuses elements nested too deep, so that a strange text cannot exhaust the stack', () => {
    expect(() => parseXml('<a>'.repeat(60) + '</a>'.repeat(60))).toThrow('demasiados niveles')
  })
})

describe('writing XML', () => {
  const sample: XmlElement = {
    tag: 'view',
    attrs: { id: 'a "b" <c> & d' },
    text: '',
    line: 0,
    children: [
      { tag: 'leaf', attrs: { note: 'línea 1\nlínea 2\ttab' }, children: [], text: '', line: 0 },
      { tag: 'text', attrs: {}, children: [], text: 'a < b & c', line: 0 },
      { tag: 'box', attrs: {}, text: '', line: 0, children: [{ tag: 'inner', attrs: { k: 'v' }, children: [], text: '', line: 0 }] },
    ],
  }

  it('indents two spaces per level and closes the elements that have nothing inside', () => {
    expect(toXml({ tag: 'a', attrs: { x: '1' }, text: '', line: 0, children: [sample.children[2] as XmlElement] })).toBe(
      ['<a x="1">', '  <box>', '    <inner k="v"/>', '  </box>', '</a>'].join('\n'),
    )
  })

  it('escapes what would break the text, and reads back what it wrote', () => {
    const text = toXml(sample)
    expect(text).toContain('id="a &quot;b&quot; &lt;c&gt; &amp; d"')
    expect(text).toContain('note="línea 1&#10;línea 2&#9;tab"')
    expect(text).toContain('<text>a &lt; b &amp; c</text>')
    expect(withoutLines(parseXml(text))).toEqual(withoutLines(sample))
  })
})
