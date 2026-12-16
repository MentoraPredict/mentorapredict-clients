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

const same = (text: string): DiffLine => ({ kind: 'same', text })
const removed = (text: string): DiffLine => ({ kind: 'removed', text })
const added = (text: string): DiffLine => ({ kind: 'added', text })

/** How many lines both texts share at the start and at the end: they are not compared again. */
function sharedEnds(a: readonly string[], b: readonly string[]) {
  let head = 0
  while (head < a.length && head < b.length && a[head] === b[head]) head += 1
  let tail = 0
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail += 1
  return { head, tail }
}

/** lengths[i][j]: how many lines the tails x[i..] and y[j..] share. */
function sharedLengths(x: readonly string[], y: readonly string[]): number[][] {
  const lengths = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0))
  for (let i = x.length - 1; i >= 0; i -= 1) {
    for (let j = y.length - 1; j >= 0; j -= 1) {
      const row = lengths[i] as number[]
      row[j] = x[i] === y[j] ? ((lengths[i + 1] as number[])[j + 1] as number) + 1 : Math.max((lengths[i + 1] as number[])[j] as number, row[j + 1] as number)
    }
  }
  return lengths
}

/** The longest common subsequence of both, with what is only in one of them. */
function compare(x: readonly string[], y: readonly string[]): DiffLine[] {
  if ((x.length + 1) * (y.length + 1) > LIMIT) return [...x.map(removed), ...y.map(added)]
  const lengths = sharedLengths(x, y)
  const lines: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) {
      lines.push(same(x[i] as string))
      i += 1
      j += 1
    } else if (((lengths[i + 1] as number[])[j] as number) >= ((lengths[i] as number[])[j + 1] as number)) {
      lines.push(removed(x[i] as string))
      i += 1
    } else {
      lines.push(added(y[j] as string))
      j += 1
    }
  }
  return [...lines, ...x.slice(i).map(removed), ...y.slice(j).map(added)]
}

export function diffLines(before: string, after: string): DiffLine[] {
  const a = linesOf(before)
  const b = linesOf(after)
  const { head, tail } = sharedEnds(a, b)
  return [
    ...a.slice(0, head).map(same),
    ...compare(a.slice(head, a.length - tail), b.slice(head, b.length - tail)),
    ...a.slice(a.length - tail).map(same),
  ]
}

/** How many lines were added and removed. */
export function diffStats(lines: readonly DiffLine[]): { added: number; removed: number } {
  return {
    added: lines.filter((line) => line.kind === 'added').length,
    removed: lines.filter((line) => line.kind === 'removed').length,
  }
}
