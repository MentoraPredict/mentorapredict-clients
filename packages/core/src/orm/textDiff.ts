/**
 * The difference between two texts, line by line, for the window that compares two versions of a view before
 * going back to one. It is the longest common subsequence of the lines, which is what `diff` does.
 */

export interface DiffLine {
  kind: 'same' | 'added' | 'removed'
  text: string
}

/** Above this many cells the table of the algorithm is too big, and the whole text is shown as replaced. */
const LIMIT = 4_000_000

const linesOf = (value: string) => (value === '' ? [] : value.replace(/\r\n/g, '\n').split('\n'))

export function diffLines(before: string, after: string): DiffLine[] {
  const a = linesOf(before)
  const b = linesOf(after)

  // What both texts share at the start and at the end is not compared again.
  let head = 0
  while (head < a.length && head < b.length && a[head] === b[head]) head += 1
  let tail = 0
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail += 1
  const x = a.slice(head, a.length - tail)
  const y = b.slice(head, b.length - tail)

  const middle: DiffLine[] = []
  if ((x.length + 1) * (y.length + 1) > LIMIT) {
    middle.push(...x.map((text): DiffLine => ({ kind: 'removed', text })), ...y.map((text): DiffLine => ({ kind: 'added', text })))
  } else {
    // lengths[i][j]: how many lines the tails x[i..] and y[j..] share.
    const lengths = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0))
    for (let i = x.length - 1; i >= 0; i -= 1) {
      for (let j = y.length - 1; j >= 0; j -= 1) {
        const row = lengths[i] as number[]
        row[j] = x[i] === y[j] ? ((lengths[i + 1] as number[])[j + 1] as number) + 1 : Math.max((lengths[i + 1] as number[])[j] as number, row[j + 1] as number)
      }
    }
    let i = 0
    let j = 0
    while (i < x.length && j < y.length) {
      if (x[i] === y[j]) {
        middle.push({ kind: 'same', text: x[i] as string })
        i += 1
        j += 1
      } else if (((lengths[i + 1] as number[])[j] as number) >= ((lengths[i] as number[])[j + 1] as number)) {
        middle.push({ kind: 'removed', text: x[i] as string })
        i += 1
      } else {
        middle.push({ kind: 'added', text: y[j] as string })
        j += 1
      }
    }
    for (; i < x.length; i += 1) middle.push({ kind: 'removed', text: x[i] as string })
    for (; j < y.length; j += 1) middle.push({ kind: 'added', text: y[j] as string })
  }

  return [
    ...a.slice(0, head).map((text): DiffLine => ({ kind: 'same', text })),
    ...middle,
    ...a.slice(a.length - tail).map((text): DiffLine => ({ kind: 'same', text })),
  ]
}

/** How many lines were added and removed. */
export function diffStats(lines: readonly DiffLine[]): { added: number; removed: number } {
  return {
    added: lines.filter((line) => line.kind === 'added').length,
    removed: lines.filter((line) => line.kind === 'removed').length,
  }
}
