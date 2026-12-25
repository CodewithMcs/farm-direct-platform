/** Builds a CSV. A leading = + - or @ would run as a formula in a spreadsheet, so those cells get a quote in front. */
export function toCsv(head: string[], rows: unknown[][]) {
  const cell = (v: unknown) => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replaceAll('"', '""')}"`
  return [head, ...rows].map((r) => r.map(cell).join(',')).join('\n')
}
export function downloadCsv(name: string, head: string[], rows: unknown[][]) {
  const url = URL.createObjectURL(new Blob(['\ufeff' + toCsv(head, rows)], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: `${name}.csv` }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
