import { amount, DAY, daysUntil, inDays, maskName } from '../../lib/format'
import { buildPayouts } from '../../lib/payouts'
import { deliveryFee, dueDate, rateFor, unitPrice } from '../../lib/pricing'
import { ORDER_STEPS, type Agreement, type Order, type OrderStatus, type Product, type ProductView, type Role, type Slot } from '../../types'
import type { Services } from '../contracts'
import { ServiceError } from '../errors'
import { demoAccounts } from './accounts'
import { commit, db, found, nextId, requireUser, respond, session } from './db'
import { mockFeedback } from './feedback'

const now = () => new Date().toISOString()
const product = (id: string) => found(db().products.find((p) => p.id === id), 'product')

function view(p: Product): ProductView {
  const reviews = db().feedback.filter((f) => f.kind === 'review' && f.productId === p.id)
  return {
    ...p,
    farmer: db().farmers.find((f) => f.id === p.farmerId)!,
    ratingCount: reviews.length,
    rating: reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0,
  }
}
function visibleOrders(): Order[] {
  const user = requireUser()
  const all = [...db().orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  if (user.role === 'admin') return all
  if (user.role === 'farmer')
    return all.filter((o) => o.farmerId === user.farmerId).map((o) => ({ ...o, buyerName: o.buyerRole === 'customer' ? maskName(o.buyerName) : o.buyerName }))
  return all.filter((o) => o.buyerId === user.id)
}
function ownAgreement(id: string, role: Role): Agreement {
  const user = requireUser('farmer', 'business')
  const a = found(db().agreements.find((x) => x.id === id && (x.farmerId === user.farmerId || x.buyerId === user.id)), 'price request')
  if (user.role !== role) throw new ServiceError('The other side has to answer this one.')
  return a
}
const answers: Partial<Record<Agreement['status'], Role>> = { Requested: 'farmer', Countered: 'business' }
function answer(id: string, change: Partial<Agreement>) {
  const status = found(db().agreements.find((x) => x.id === id), 'price request').status
  const role = answers[status]
  if (!role) throw new ServiceError(`This request is already ${status.toLowerCase()}.`)
  Object.assign(ownAgreement(id, role), change)
  commit()
}

export const mockServices: Services = {
  auth: {
    current: () => respond(() => session.user()),
    login: (email, password) => respond(() => {
      const account = demoAccounts.find((a) => a.email === email.trim().toLowerCase())
      if (!account || account.password !== password) throw new ServiceError('That email and password do not match. Check both, or pick a demo account below.')
      const user = found(db().users.find((u) => u.email === account.email), 'account')
      if (!user.active) throw new ServiceError('This account is suspended. An admin can restore it.')
      session.start(user.id)
      return user
    }),
    logout: () => respond(() => session.end()),
    updateProfile: (input) => respond(() => {
      const user = requireUser()
      if (input.name.trim().length < 2) throw new ServiceError('Enter your name.')
      Object.assign(user, input, { name: input.name.trim() })
      commit()
      return user
    }),
    demoAccounts: () => demoAccounts,
  },
  products: {
    list: () => respond(() => {
      const admin = session.user()?.role === 'admin'
      return db().products.filter((p) => admin || p.active).map(view)
    }),
    mine: () => respond(() => {
      const user = requireUser('farmer')
      return db().products.filter((p) => p.farmerId === user.farmerId).map(view)
    }),
    get: (id) => respond(() => view(product(id))),
    save: (input, id) => respond(() => {
      const user = requireUser('farmer')
      if (id) {
        const existing = product(id)
        if (existing.farmerId !== user.farmerId) throw new ServiceError('You can only edit your own produce.')
        Object.assign(existing, input)
        commit()
        return existing
      }
      const created: Product = { ...input, id: nextId('p'), farmerId: user.farmerId!, active: true, harvested: now() }
      db().products.push(created)
      commit()
      return created
    }),
    setActive: (id, active) => respond(() => {
      const user = requireUser('farmer', 'admin')
      const p = product(id)
      if (user.role === 'farmer' && p.farmerId !== user.farmerId) throw new ServiceError('You can only change your own produce.')
      p.active = active
      commit()
    }),
  },
  farmers: {
    list: () => respond(() => db().farmers),
    get: (id) => respond(() => found(db().farmers.find((f) => f.id === id), 'farm')),
    setVerified: (id, verified) => respond(() => {
      requireUser('admin')
      found(db().farmers.find((f) => f.id === id), 'farm').verified = verified
      commit()
    }),
  },
  orders: {
    list: () => respond(visibleOrders),
    get: (id) => respond(() => found(visibleOrders().find((o) => o.id === id), 'order')),
    place: ({ lines, address, city, method, slot, expectedPaise }) => respond(() => {
      const user = requireUser('customer', 'business')
      if (!lines.length) throw new ServiceError('Your cart is empty.')
      if (slot) checkSlot(slot, rateFor(db().deliveryRates, user.role).days)
      const rows = lines.map((l) => ({ p: product(l.productId), qty: l.qty }))
      // Check everything before changing anything, so a failed checkout leaves stock untouched.
      for (const { p, qty } of rows) {
        if (!Number.isInteger(qty) || qty < 1) throw new ServiceError(`Enter a whole quantity for ${p.name}.`)
        if (!p.active) throw new ServiceError(`${p.name} is no longer on sale. Remove it to continue.`)
        if (qty > p.stock) throw new ServiceError(`Only ${amount(p.stock, p.unit)} of ${p.name} left. Reduce the quantity to continue.`)
      }
      const deals = db().agreements.filter((a) => a.buyerId === user.id)
      const created = [...new Set(rows.map((r) => r.p.farmerId))].map((farmerId): Order => {
        const items = rows.filter((r) => r.p.farmerId === farmerId).map(({ p, qty }) => {
          return { productId: p.id, name: p.name, art: p.art, unit: p.unit, qty, pricePaise: unitPrice(p, qty, user.role, deals) }
        })
        const subtotalPaise = items.reduce((s, i) => s + i.qty * i.pricePaise, 0)
        const deliveryPaise = deliveryFee(subtotalPaise, rateFor(db().deliveryRates, user.role))
        return {
          id: nextId('FD'), buyerId: user.id, buyerName: user.name, buyerRole: user.role as 'customer' | 'business', farmerId,
          farmName: db().farmers.find((f) => f.id === farmerId)!.farm, items, subtotalPaise, deliveryPaise, totalPaise: subtotalPaise + deliveryPaise,
          status: 'Placed', address, city, slot, createdAt: now(), history: [{ status: 'Placed', at: now() }],
          payment: { method, status: method === 'Cash on delivery' ? 'Due on delivery' : 'Simulated paid' },
        }
      })
      if (expectedPaise !== undefined && expectedPaise !== created.reduce((s, o) => s + o.totalPaise, 0))
        throw new ServiceError('A price or delivery charge has just changed. Check the new total, then place the order again.')
      for (const { p, qty } of rows) p.stock -= qty
      db().orders.push(...created)
      commit()
      return created
    }),
    setStatus: (id, status) => respond(() => {
      const user = requireUser()
      found(visibleOrders().find((o) => o.id === id), 'order')
      const order = db().orders.find((o) => o.id === id)!
      const buyer = user.role === 'customer' || user.role === 'business'
      if (buyer && !(status === 'Cancelled' && order.status === 'Placed')) throw new ServiceError('You can cancel an order only before the farm confirms it.')
      if (!canMove(order.status, status)) throw new ServiceError(`An order that is ${order.status.toLowerCase()} cannot move to ${status.toLowerCase()}.`)
      order.status = status
      order.history.push({ status, at: now() })
      if (status === 'Cancelled') {
        for (const i of order.items) { const p = db().products.find((x) => x.id === i.productId); if (p) p.stock += i.qty }
        order.payment.status = 'Simulated refund'
      }
      if (status === 'Delivered') order.payment.status = 'Simulated paid'
      commit()
    }),
    recurring: () => respond(() => {
      const user = requireUser('business')
      return db().recurring.filter((r) => r.buyerId === user.id)
    }),
    createRecurring: (productId, qty, every) => respond(() => {
      const user = requireUser('business')
      const p = product(productId)
      if (!Number.isInteger(qty) || qty < 1) throw new ServiceError('Enter a whole quantity.')
      const days = { Week: 7, 'Two weeks': 14, Month: 30 }[every]
      db().recurring.unshift({ id: nextId('RO'), buyerId: user.id, productId, productName: p.name, art: p.art, unit: p.unit, qty, every, next: new Date(Date.now() + days * 86_400_000).toISOString(), active: true })
      commit()
    }),
    setRecurringActive: (id, active) => respond(() => {
      const user = requireUser('business')
      found(db().recurring.find((r) => r.id === id && r.buyerId === user.id), 'recurring order').active = active
      commit()
    }),
  },
  pricing: {
    agreements: () => respond(() => {
      const user = requireUser('farmer', 'business', 'admin')
      return db().agreements
        .filter((a) => user.role === 'admin' || a.farmerId === user.farmerId || a.buyerId === user.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }),
    request: (productId, weeklyQty, offerPaise, note) => respond(() => {
      const user = requireUser('business')
      const p = product(productId)
      if (offerPaise >= p.pricePaise) throw new ServiceError('Your offer is not below the list price.')
      if (db().agreements.some((a) => a.buyerId === user.id && a.productId === productId && a.status !== 'Declined'))
        throw new ServiceError(`You already have a request or agreement for ${p.name}.`)
      db().agreements.push({
        id: nextId('PA'), buyerId: user.id, businessName: user.name, farmerId: p.farmerId, farmName: view(p).farmer.farm, productId, productName: p.name,
        art: p.art, unit: p.unit, weeklyQty, listPaise: p.pricePaise, offerPaise, status: 'Requested', note, createdAt: now(),
      })
      commit()
    }),
    accept: (id) => respond(() => answer(id, { status: 'Accepted' })),
    decline: (id) => respond(() => answer(id, { status: 'Declined' })),
    counter: (id, offerPaise) => respond(() => { requireUser('farmer'); answer(id, { status: 'Countered', offerPaise }) }),
  },
  inventory: {
    setStock: (id, stock) => respond(() => {
      const user = requireUser('farmer')
      const p = product(id)
      if (p.farmerId !== user.farmerId) throw new ServiceError('You can only change your own stock.')
      if (!Number.isInteger(stock) || stock < 0) throw new ServiceError('Stock must be zero or a whole number above it.')
      p.stock = stock
      commit()
    }),
    harvests: () => respond(() => db().harvests.filter((h) => +new Date(h.date) > Date.now() - DAY).sort((a, b) => a.date.localeCompare(b.date))),
    addHarvest: (productId, date, qty) => respond(() => {
      const user = requireUser('farmer')
      const p = product(productId)
      if (p.farmerId !== user.farmerId) throw new ServiceError('You can only plan harvests of your own produce.')
      if (!Number.isInteger(qty) || qty < 1) throw new ServiceError('Enter a whole quantity.')
      if (!(+new Date(date) > Date.now())) throw new ServiceError('Choose a date after today.')
      db().harvests.push({ id: nextId('HV'), farmerId: p.farmerId, farmName: view(p).farmer.farm, productId, productName: p.name, art: p.art, unit: p.unit, date, qty })
      commit()
    }),
    removeHarvest: (id) => respond(() => {
      const user = requireUser('farmer')
      const h = found(db().harvests.find((x) => x.id === id && x.farmerId === user.farmerId), 'harvest')
      db().harvests = db().harvests.filter((x) => x !== h)
      commit()
    }),
  },
  payments: {
    list: () => respond(() => visibleOrders().map((o) => ({
      id: o.id.replace('FD', 'PAY'), orderId: o.id, payer: o.buyerName, farmName: o.farmName, amountPaise: o.totalPaise, method: o.payment.method, status: o.payment.status, at: o.createdAt,
    }))),
    payouts: () => respond(() => { requireUser('farmer', 'admin'); return buildPayouts(visibleOrders()) }),
  },
  deliveries: {
    list: () => respond(() => visibleOrders().filter((o) => o.status !== 'Cancelled').map((o) => ({
      id: o.id.replace('FD', 'DL'), orderId: o.id, farmName: o.farmName, city: o.city, status: o.status,
      partner: Number(o.id.slice(3)) % 2 ? 'Kongu Cold Chain' : 'Delta Express', chargePaise: o.deliveryPaise, due: dueDate(o),
    }))),
    rates: () => respond(() => db().deliveryRates),
    setRates: (rates) => respond(() => {
      requireUser('admin')
      for (const { chargePaise, freeAbovePaise, days } of [rates.customer, rates.business]) {
        if (!Number.isInteger(chargePaise) || chargePaise < 0) throw new ServiceError('A delivery charge must be zero or more.')
        if (freeAbovePaise !== null && (!Number.isInteger(freeAbovePaise) || freeAbovePaise <= 0)) throw new ServiceError('The free delivery amount must be above zero, or left empty.')
        if (!Number.isInteger(days) || days < 1 || days > 14) throw new ServiceError('Delivery days must be from 1 to 14.')
      }
      db().deliveryRates = rates
      commit()
    }),
    reschedule: (orderId, slot) => respond(() => {
      const user = requireUser('customer', 'business')
      const o = found(db().orders.find((x) => x.id === orderId && x.buyerId === user.id), 'order')
      if (!['Placed', 'Confirmed', 'Packed'].includes(o.status)) throw new ServiceError('This order has already left the farm, so its delivery cannot be moved.')
      // The day already agreed stays available, even if it is sooner than a new order could get.
      checkSlot(slot, Math.max(1, Math.min(daysUntil(dueDate(o)), rateFor(db().deliveryRates, user.role).days)))
      o.slot = slot
      commit()
    }),
  },
  wishlist: {
    list: () => respond(() => db().wishlists[requireUser('customer', 'business').id] ?? []),
    toggle: (productId) => respond(() => {
      const user = requireUser('customer', 'business')
      const list = db().wishlists[user.id] ?? []
      const adding = !list.includes(product(productId).id)
      db().wishlists[user.id] = adding ? [productId, ...list] : list.filter((x) => x !== productId)
      commit()
      return adding
    }),
  },
  admin: {
    users: () => respond(() => { requireUser('admin'); return db().users }),
    setUserActive: (id, active) => respond(() => {
      const me = requireUser('admin')
      if (me.id === id) throw new ServiceError('You cannot suspend your own account.')
      found(db().users.find((u) => u.id === id), 'user').active = active
      commit()
    }),
    supportStaff: () => respond(() => { requireUser('admin'); return ['Meena Krishnan', 'Vignesh Babu', 'Sara Thomas'] }),
  },
  feedback: mockFeedback,
}

function checkSlot({ date }: Slot, earliest: number) {
  const days = daysUntil(date)
  if (!(days >= earliest && days <= 31)) throw new ServiceError(`The earliest delivery is ${inDays(earliest)}, and the latest is in 31 days. Choose another day.`)
}
function canMove(from: OrderStatus, to: OrderStatus) {
  if (from === 'Delivered' || from === 'Cancelled') return false
  if (to === 'Cancelled') return from === 'Placed' || from === 'Confirmed'
  return ORDER_STEPS.indexOf(to as never) === ORDER_STEPS.indexOf(from as never) + 1
}
