const integer = new Intl.NumberFormat('id-ID')

/** 1455 → "1.455" */
export function formatNumber(n: number) {
  return integer.format(n)
}

/** 0.812 → "81%" (or "81,2%" with one digit). */
export function formatPercent(ratio: number, digits = 0) {
  return `${(ratio * 100).toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`
}

/**
 * Split `total` across buckets in proportion to `weights`, using the largest
 * remainders so the parts always add up to `total`.
 */
export function distribute(total: number, weights: readonly number[]) {
  const sum = weights.reduce((a, b) => a + b, 0) || 1
  const exact = weights.map((w) => (w / sum) * total)
  const parts = exact.map(Math.floor)
  let left = total - parts.reduce((a, b) => a + b, 0)
  const order = exact.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0])
  for (const [, i] of order) {
    if (left <= 0) break
    parts[i] += 1
    left -= 1
  }
  return parts
}

/** Round an axis tick step up to 1, 2, 2.5, 5 or 7.5 × 10ⁿ. */
export function niceStep(raw: number) {
  const pow = 10 ** Math.floor(Math.log10(Math.max(raw, 1)))
  const m = raw / pow
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : m <= 7.5 ? 7.5 : 10) * pow
}

/** Format a value using at least two digits. */
export function padTwoDigits(n: number) {
  return String(n).padStart(2, '0')
}
