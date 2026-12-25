import type { Agreement, DeliveryRate, DeliveryRates, Order, Product, Role } from '../types'

/** Starting charges. An admin can change them, so read the current ones from the delivery service. */
export const DEFAULT_RATES: DeliveryRates = {
  customer: { chargePaise: 4_000, freeAbovePaise: 50_000, days: 2 },
  business: { chargePaise: 15_000, freeAbovePaise: 500_000, days: 2 },
}
export const PLATFORM_FEE = 0.08

/** The price one unit costs this buyer: an accepted agreement first, then the bulk price, then the list price. */
export function unitPrice(p: Product, qty: number, role: Role | undefined, agreements: Agreement[] = []) {
  if (role !== 'business') return p.pricePaise
  const deal = agreements.find((a) => a.productId === p.id && a.status === 'Accepted')
  if (deal) return deal.offerPaise
  return qty >= p.bulkMin ? p.bulkPricePaise : p.pricePaise
}
export const rateFor = (rates: DeliveryRates, role: Role | undefined) => rates[role === 'business' ? 'business' : 'customer']
/** Charged once for each farm in an order. */
export const deliveryFee = (subtotal: number, rate: DeliveryRate) => (rate.freeAbovePaise !== null && subtotal >= rate.freeAbovePaise ? 0 : rate.chargePaise)
export const farmerShare = (subtotal: number) => Math.round(subtotal * (1 - PLATFORM_FEE))
/** The day the buyer chose, or two days after ordering for orders without a slot. */
export const dueDate = (o: Order) => o.slot?.date ?? new Date(+new Date(o.createdAt) + 2 * 86_400_000).toISOString()
