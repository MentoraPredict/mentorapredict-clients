/** One cell of a CSV: quoted when it has a comma, a quote or a line break. */
const cell = (value: string) => (/[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)

export const toCsv = (rows: readonly (readonly string[])[]) => rows.map((row) => row.map(cell).join(',')).join('\r\n')

/** Downloads the rows as a file that Excel opens with its accents right (UTF-8 with a mark at the start). */
export function downloadCsv(filename: string, rows: readonly (readonly string[])[]) {
  const url = URL.createObjectURL(new Blob(['\uFEFF', toCsv(rows)], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
