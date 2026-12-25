import type { Agreement, Order, Product, Role } from '../types'

export const FREE_DELIVERY_PAISE = 50_000
export const DELIVERY_PAISE = 4_000
export const PLATFORM_FEE = 0.08

/** The price one unit costs this buyer: an accepted agreement first, then the bulk price, then the list price. */
export function unitPrice(p: Product, qty: number, role: Role | undefined, agreements: Agreement[] = []) {
  if (role !== 'business') return p.pricePaise
  const deal = agreements.find((a) => a.productId === p.id && a.status === 'Accepted')
  if (deal) return deal.offerPaise
  return qty >= p.bulkMin ? p.bulkPricePaise : p.pricePaise
}
export const deliveryFee = (subtotal: number) => (subtotal >= FREE_DELIVERY_PAISE ? 0 : DELIVERY_PAISE)
export const farmerShare = (subtotal: number) => Math.round(subtotal * (1 - PLATFORM_FEE))
/** The day the buyer chose, or two days after ordering for orders without a slot. */
export const dueDate = (o: Order) => o.slot?.date ?? new Date(+new Date(o.createdAt) + 2 * 86_400_000).toISOString()
