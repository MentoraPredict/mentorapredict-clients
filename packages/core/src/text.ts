/** Cuts every copy of one character at the end. A regular expression such as `/\/+$/` backtracks. */
export function withoutTrailing(value: string, character: string): string {
  let end = value.length
  while (end > 0 && value[end - 1] === character) end -= 1
  return value.slice(0, end)
}

export const withoutTrailingSlashes = (value: string) => withoutTrailing(value, '/')
