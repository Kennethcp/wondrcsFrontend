/** Save text as a CSV file in the browser. */
export function downloadCsv(filename: string, text: string) {
  // BOM so Excel opens the UTF-8 file with the right characters.
  const url = URL.createObjectURL(new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  URL.revokeObjectURL(url)
}

/** Rows as CSV: every cell quoted, semicolon-separated (Excel in id-ID). */
export function toCsv(rows: readonly (readonly string[])[]) {
  return rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(';')).join('\r\n')
}
