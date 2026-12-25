import { ASPECTS, type Feedback, type Order } from '../types'
import { DAY } from './format'

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const label = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })

/** Totals per week for the last `weeks` weeks, oldest first. Cancelled orders do not count. */
export function weekly(orders: Order[], value: (o: Order) => number, weeks = 8, now = Date.now()) {
  return Array.from({ length: weeks }, (_, i) => {
    const end = now - (weeks - 1 - i) * 7 * DAY
    const start = end - 7 * DAY
    return {
      label: `${label.format(start + DAY)} to ${label.format(end)}`,
      value: sum(orders.filter((o) => o.status !== 'Cancelled' && +new Date(o.createdAt) > start && +new Date(o.createdAt) <= end).map(value)),
    }
  })
}
/** Percentage change of the last four weeks against the four before. */
export function change(points: { value: number }[]) {
  const [before, after] = [sum(points.slice(0, 4).map((p) => p.value)), sum(points.slice(4).map((p) => p.value))]
  return before ? Math.round(((after - before) / before) * 100) : 0
}
export const last4 = (points: { value: number }[]) => sum(points.slice(4).map((p) => p.value))

export function totals<T>(rows: T[], key: (r: T) => string, value: (r: T) => number = () => 1) {
  const map = new Map<string, number>()
  for (const r of rows) map.set(key(r), (map.get(key(r)) ?? 0) + value(r))
  return [...map].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
}
export const average = (xs: number[]) => (xs.length ? sum(xs) / xs.length : 0)
export const reviewsOf = (f: Feedback[]) => f.filter((x) => x.kind === 'review')
export const aspectAverages = (f: Feedback[]) =>
  ASPECTS.map((label) => ({ label, value: average(f.flatMap((x) => x.aspects[label] ?? [])) })).filter((a) => a.value > 0)
export const starCounts = (f: Feedback[]) => [5, 4, 3, 2, 1].map((n) => ({ label: `${n} star${n > 1 ? 's' : ''}`, value: f.filter((x) => x.rating === n).length }))
