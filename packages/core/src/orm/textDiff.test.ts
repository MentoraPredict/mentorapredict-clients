import { describe, expect, it } from 'vitest'
import { diffLines, diffStats } from './textDiff'

const marks = (before: string, after: string) => diffLines(before, after).map((line) => `${line.kind === 'same' ? ' ' : line.kind === 'added' ? '+' : '-'}${line.text}`)

describe('the difference between two texts', () => {
  it('has only equal lines when the texts are the same', () => {
    expect(marks('a\nb', 'a\nb')).toEqual([' a', ' b'])
    expect(diffStats(diffLines('a\nb', 'a\nb'))).toEqual({ added: 0, removed: 0 })
  })

  it('shows a changed line as the old one removed and the new one added', () => {
    expect(marks('a\nb\nc', 'a\nx\nc')).toEqual([' a', '-b', '+x', ' c'])
  })

  it('shows lines that were added or removed in the middle, at the start and at the end', () => {
    expect(marks('a\nc', 'a\nb\nc')).toEqual([' a', '+b', ' c'])
    expect(marks('a\nb\nc', 'a\nc')).toEqual([' a', '-b', ' c'])
    expect(marks('b', 'a\nb\nc')).toEqual(['+a', ' b', '+c'])
  })

  it('finds the longest run of lines that both texts share', () => {
    expect(marks('a\nb\nc\nd', 'b\nc\nx\nd')).toEqual(['-a', ' b', ' c', '+x', ' d'])
  })

  it('handles an empty text on either side, and the line breaks of Windows', () => {
    expect(marks('', 'a\nb')).toEqual(['+a', '+b'])
    expect(marks('a\nb', '')).toEqual(['-a', '-b'])
    expect(marks('', '')).toEqual([])
    expect(marks('a\r\nb', 'a\nb')).toEqual([' a', ' b'])
  })

  it('counts what changed', () => {
    expect(diffStats(diffLines('a\nb\nc', 'a\nx\ny\nc'))).toEqual({ added: 2, removed: 1 })
  })

  it('shows the whole text as replaced when it is too big to compare line by line', () => {
    const big = (prefix: string) => Array.from({ length: 2100 }, (_, n) => `${prefix}${n}`).join('\n')
    const stats = diffStats(diffLines(big('a'), big('b')))
    expect(stats).toEqual({ added: 2100, removed: 2100 })
  })
})
