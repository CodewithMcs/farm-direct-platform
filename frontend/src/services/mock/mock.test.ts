import { beforeEach, describe, expect, it } from 'vitest'
import type { FeedbackInput } from '../../types'
import { mockServices as s } from '.'
import { demoAccounts } from './accounts'
import { resetDemo, session } from './db'

const as = async (role: string) => {
  const a = demoAccounts.find((x) => x.role === role)!
  return s.auth.login(a.email, a.password)
}
const order = (qty = 2, productId = 'p1') => s.orders.place({ lines: [{ productId, qty }], address: '1 Test Street', city: 'Chennai', method: 'UPI' })
const review = (over: Partial<FeedbackInput> = {}): FeedbackInput => ({ kind: 'review', category: 'Product', rating: 5, aspects: {}, comment: 'Fresh and well packed.', ...over })

beforeEach(() => { resetDemo(); session.end() })

describe('login', () => {
  it.each(demoAccounts)('signs in $label with the right role', async ({ email, password, role }) => {
    expect((await s.auth.login(email, password)).role).toBe(role)
    expect((await s.auth.current())?.role).toBe(role)
    await s.auth.logout()
    expect(await s.auth.current()).toBeNull()
  })
  it('rejects a wrong password', async () => {
    await expect(s.auth.login('admin@farmdirect.demo', 'nope')).rejects.toThrow('do not match')
  })
  it('blocks a suspended user', async () => {
    await as('admin')
    await s.admin.setUserActive('u-customer', false)
    await expect(as('customer')).rejects.toThrow('suspended')
  })
})

describe('permissions', () => {
  it('needs a session for orders', async () => { await expect(s.orders.list()).rejects.toThrow('Sign in') })
  it('keeps admin tools from customers', async () => {
    await as('customer')
    await expect(s.admin.users()).rejects.toThrow('access')
    await expect(s.feedback.setStatus('FB-201', 'Resolved')).rejects.toThrow('access')
  })
  it('shows farmers only their own orders and feedback, with buyers masked and notes removed', async () => {
    await as('farmer')
    const [orders, feedback] = [await s.orders.list(), await s.feedback.list()]
    expect(orders.length).toBeGreaterThan(5)
    expect(orders.every((o) => o.farmerId === 'f1')).toBe(true)
    expect(feedback.every((f) => f.farmerId === 'f1' && f.notes.length === 0)).toBe(true)
    expect(orders.some((o) => o.buyerName === 'Ananya Iyer')).toBe(false)
  })
  it('stops a farmer editing another farm', async () => {
    await as('farmer')
    await expect(s.inventory.setStock('p6', 5)).rejects.toThrow('own stock')
  })
})

describe('orders', () => {
  it('takes stock on checkout and returns it on cancel', async () => {
    await as('customer')
    const before = (await s.products.get('p1')).stock
    const [o] = await order(3)
    expect((await s.products.get('p1')).stock).toBe(before - 3)
    await s.orders.setStatus(o.id, 'Cancelled')
    expect((await s.products.get('p1')).stock).toBe(before)
  })
  it('never oversells, and leaves stock alone when checkout fails', async () => {
    await as('customer')
    const before = (await s.products.get('p1')).stock
    await expect(s.orders.place({ lines: [{ productId: 'p1', qty: 1 }, { productId: 'p15', qty: 999 }], address: 'x', city: 'y', method: 'UPI' })).rejects.toThrow('left')
    expect((await s.products.get('p1')).stock).toBe(before)
  })
  it('creates one order per farm', async () => {
    await as('customer')
    const made = await s.orders.place({ lines: [{ productId: 'p1', qty: 1 }, { productId: 'p6', qty: 1 }], address: 'x', city: 'y', method: 'UPI' })
    expect(made.map((o) => o.farmerId)).toEqual(['f1', 'f2'])
  })
  it('moves one step at a time', async () => {
    await as('customer')
    const [o] = await order()
    await as('farmer')
    await expect(s.orders.setStatus(o.id, 'Delivered')).rejects.toThrow('cannot move')
    for (const step of ['Confirmed', 'Packed', 'Out for delivery', 'Delivered'] as const) await s.orders.setStatus(o.id, step)
    expect((await s.orders.get(o.id)).status).toBe('Delivered')
  })
})

describe('price agreements', () => {
  it('applies an accepted price at checkout', async () => {
    await as('farmer')
    await s.pricing.accept('PA-33')
    await as('business')
    const [o] = await order(1)
    expect(o.items[0].pricePaise).toBe(3000)
  })
  it('does not let a business accept its own request', async () => {
    await as('business')
    await expect(s.pricing.accept('PA-33')).rejects.toThrow('other side')
  })
})

describe('feedback', () => {
  const delivered = async () => (await s.orders.list()).find((o) => o.status === 'Delivered')!
  it('accepts one review per delivered item', async () => {
    await as('customer')
    const o = await delivered()
    const input = review({ orderId: o.id, productId: o.items[0].productId })
    await s.feedback.create(input)
    await expect(s.feedback.create(input)).rejects.toThrow('already reviewed')
  })
  it('refuses a review before delivery', async () => {
    await as('customer')
    const [o] = await order()
    await expect(s.feedback.create(review({ orderId: o.id, productId: 'p1' }))).rejects.toThrow('delivered')
  })
  it('validates rating and comment', async () => {
    await as('customer')
    await expect(s.feedback.create(review({ kind: 'platform', rating: 0 }))).rejects.toThrow('rating')
    await expect(s.feedback.create(review({ kind: 'platform', comment: 'ok' }))).rejects.toThrow('10 characters')
  })
  it('lets the author edit or withdraw only while it is new', async () => {
    await as('customer')
    const f = await s.feedback.create(review({ kind: 'platform' }))
    await s.feedback.update(f.id, { rating: 3, aspects: {}, comment: 'Changed my mind on this.' })
    await as('admin')
    await s.feedback.setStatus(f.id, 'Under review')
    await as('customer')
    await expect(s.feedback.withdraw(f.id)).rejects.toThrow('no longer')
    expect((await s.feedback.list()).find((x) => x.id === f.id)).toMatchObject({ rating: 3, status: 'Under review' })
  })
})

describe('wishlist, profile, harvests and delivery', () => {
  const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString()
  it('saves and removes wishlist items per person', async () => {
    await as('customer')
    expect(await s.wishlist.toggle('p1')).toBe(true)
    expect(await s.wishlist.list()).toContain('p1')
    await as('business')
    expect(await s.wishlist.list()).not.toContain('p1')
  })
  it('keeps profile changes', async () => {
    await as('customer')
    await s.auth.updateProfile({ name: 'Ananya R', city: 'Chennai', phone: '9000000000', address: '2 New Street' })
    expect((await s.auth.current())?.address).toBe('2 New Street')
  })
  it('lets farmers plan only their own future harvests', async () => {
    await as('farmer')
    await s.inventory.addHarvest('p1', inDays(3), 40)
    expect((await s.inventory.harvests()).some((h) => h.productId === 'p1' && h.qty === 40)).toBe(true)
    await expect(s.inventory.addHarvest('p6', inDays(3), 40)).rejects.toThrow('your own')
    await expect(s.inventory.addHarvest('p1', inDays(-3), 40)).rejects.toThrow('after today')
  })
  it('moves a delivery until it leaves the farm', async () => {
    await as('business')
    const [o] = await order(1)
    await s.deliveries.reschedule(o.id, { date: inDays(5), window: 'Morning, 6 to 10' })
    expect((await s.orders.get(o.id)).slot?.window).toBe('Morning, 6 to 10')
    const sent = (await s.orders.list()).find((x) => x.status === 'Out for delivery')!
    await expect(s.deliveries.reschedule(sent.id, { date: inDays(5), window: 'Morning, 6 to 10' })).rejects.toThrow('already left')
  })
  it('makes payouts add up to delivered sales less the fee', async () => {
    await as('farmer')
    const sold = (await s.orders.list()).filter((o) => o.status === 'Delivered').reduce((n, o) => n + o.subtotalPaise, 0)
    const payouts = await s.payments.payouts()
    expect(payouts.reduce((n, p) => n + p.soldPaise, 0)).toBe(sold)
    expect(payouts.every((p) => p.netPaise + p.feePaise === p.soldPaise && p.farmerId === 'f1')).toBe(true)
  })
})

describe('delivery charges', () => {
  const place = (qty: number, expectedPaise?: number, lines = [{ productId: 'p1', qty }]) => s.orders.place({ lines, address: '1 Test Street', city: 'Chennai', method: 'UPI', expectedPaise })
  it('charges customers until the free amount', async () => {
    await as('customer')
    expect((await place(11))[0].deliveryPaise).toBe(4000) // 11 x 42 = 462
    expect((await place(12))[0].deliveryPaise).toBe(0) // 12 x 42 = 504
  })
  it('uses the business rate, once per farm', async () => {
    await as('business')
    const made = await place(0, undefined, [{ productId: 'p1', qty: 1 }, { productId: 'p6', qty: 1 }])
    expect(made.map((o) => o.deliveryPaise)).toEqual([15000, 15000])
  })
  it('lets only admins change charges, and leaves old orders alone', async () => {
    const rates = { customer: { chargePaise: 6000, freeAbovePaise: null, days: 4 }, business: { chargePaise: 0, freeAbovePaise: null, days: 1 } }
    await as('customer')
    const [old] = await place(1)
    await expect(s.deliveries.setRates(rates)).rejects.toThrow('access')
    await as('admin')
    await s.deliveries.setRates(rates)
    await as('customer')
    expect((await place(100))[0].deliveryPaise).toBe(6000)
    expect((await s.orders.get(old.id)).deliveryPaise).toBe(4000)
  })
  it('does not accept a delivery day sooner than the farm can manage', async () => {
    const on = (n: number) => s.orders.place({ lines: [{ productId: 'p1', qty: 1 }], address: '1 Test Street', city: 'Chennai', method: 'UPI', slot: { date: new Date(Date.now() + n * 86_400_000).toISOString(), window: 'Morning, 6 to 10' } })
    await as('customer')
    await expect(on(1)).rejects.toThrow('earliest delivery is in 2 days')
    expect((await on(2))[0].slot).toBeDefined()
  })
  it('refuses an order when the total is not what the buyer saw, and keeps the stock', async () => {
    await as('customer')
    const before = (await s.products.get('p1')).stock
    await expect(place(1, 4200)).rejects.toThrow('just changed')
    expect((await s.products.get('p1')).stock).toBe(before)
    expect((await place(1, 8200))[0].totalPaise).toBe(8200)
  })
})
