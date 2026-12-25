import type { Order, Payout } from '../types'
import { DAY } from './format'
import { farmerShare } from './pricing'

const PAY_AFTER_DAYS = 9 // Wednesday after the week closes on Sunday

function monday(iso: string) {
  const d = new Date(iso)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

/** Groups delivered orders into one payout per farm per week, newest first. */
export function buildPayouts(orders: Order[], now = Date.now()): Payout[] {
  const map = new Map<string, Payout>()
  for (const o of orders) {
    if (o.status !== 'Delivered') continue
    const start = monday(o.createdAt)
    const key = `${o.farmerId}-${+start}`
    const payOn = +start + PAY_AFTER_DAYS * DAY
    const p = map.get(key) ?? {
      id: `PO-${o.farmerId.toUpperCase()}-${start.getMonth() + 1}${String(start.getDate()).padStart(2, '0')}`, farmerId: o.farmerId, farmName: o.farmName, weekStart: start.toISOString(),
      payOn: new Date(payOn).toISOString(), orders: 0, soldPaise: 0, feePaise: 0, netPaise: 0, status: payOn < now ? 'Simulated paid' as const : 'Upcoming' as const,
    }
    p.orders++
    p.soldPaise += o.subtotalPaise
    p.netPaise += farmerShare(o.subtotalPaise)
    p.feePaise = p.soldPaise - p.netPaise
    map.set(key, p)
  }
  return [...map.values()].sort((a, b) => b.weekStart.localeCompare(a.weekStart) || a.farmName.localeCompare(b.farmName))
}

export const PAYOUT_HEAD = ['Payout', 'Farm', 'Week from', 'Orders', 'Sold (INR)', 'Fee (INR)', 'Farmer earns (INR)', 'Pay date', 'Status']
export const payoutRow = (p: Payout) => [p.id, p.farmName, p.weekStart.slice(0, 10), p.orders, p.soldPaise / 100, p.feePaise / 100, p.netPaise / 100, p.payOn.slice(0, 10), p.status]
