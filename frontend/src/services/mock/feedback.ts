import { maskName } from '../../lib/format'
import type { Feedback, User } from '../../types'
import type { FeedbackService } from '../contracts'
import { ServiceError } from '../errors'
import { commit, db, found, nextId, requireUser, respond } from './db'

const now = () => new Date().toISOString()
const newest = (a: Feedback, b: Feedback) => b.createdAt.localeCompare(a.createdAt)

/** Removes what the viewer must not see: internal notes for everyone but admins, full buyer names for farmers. */
function present(f: Feedback, viewer: User | null): Feedback {
  if (viewer?.role === 'admin') return f
  const { assignee: _assignee, ...rest } = f
  return { ...rest, notes: [], userName: viewer?.id === f.userId ? f.userName : maskName(f.userName) }
}
const canSee = (f: Feedback, u: User) => u.role === 'admin' || f.userId === u.id || (u.role === 'farmer' && f.farmerId === u.farmerId)
const mine = (id: string) => {
  const user = requireUser()
  const f = found(db().feedback.find((x) => x.id === id && x.userId === user.id), 'feedback')
  if (f.status !== 'New') throw new ServiceError('This can no longer be changed because the team has started on it.')
  return f
}
function checkRating(rating: number) {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ServiceError('Choose a rating from 1 to 5 stars.')
}
const adminEdit = (id: string, edit: (f: Feedback, admin: User) => void) => respond(() => {
  const admin = requireUser('admin')
  edit(found(db().feedback.find((x) => x.id === id), 'feedback'), admin)
  commit()
})

export const mockFeedback: FeedbackService = {
  list: () => respond(() => {
    const user = requireUser()
    return db().feedback.filter((f) => canSee(f, user)).sort(newest).map((f) => present(f, user))
  }),
  forProduct: (productId) => respond(() => db().feedback.filter((f) => f.kind === 'review' && f.productId === productId).sort(newest).map((f) => present(f, null))),
  create: (input) => respond(() => {
    const user = requireUser('customer', 'business')
    checkRating(input.rating)
    if (input.comment.trim().length < 10) throw new ServiceError('Write at least 10 characters so we know what happened.')
    const order = input.orderId ? found(db().orders.find((o) => o.id === input.orderId && o.buyerId === user.id), 'order') : undefined
    const item = input.productId ? found(order?.items.find((i) => i.productId === input.productId), 'item in that order') : undefined
    if (input.kind === 'review') {
      if (!order || !item) throw new ServiceError('Choose the item you want to review.')
      if (order.status !== 'Delivered') throw new ServiceError('You can review an item once it has been delivered.')
      if (db().feedback.some((f) => f.kind === 'review' && f.userId === user.id && f.orderId === order.id && f.productId === item.productId))
        throw new ServiceError('You have already reviewed this item.')
    }
    const created: Feedback = {
      ...input, comment: input.comment.trim(), id: nextId('FB'), userId: user.id, userName: user.name, productName: item?.name, farmerId: order?.farmerId, farmName: order?.farmName,
      status: 'New', createdAt: now(), history: [{ status: 'New', at: now() }], responses: [], notes: [],
    }
    db().feedback.push(created)
    commit()
    return present(created, user)
  }),
  update: (id, { rating, aspects, comment }) => respond(() => {
    checkRating(rating)
    if (comment.trim().length < 10) throw new ServiceError('Write at least 10 characters so we know what happened.')
    Object.assign(mine(id), { rating, aspects, comment: comment.trim() })
    commit()
  }),
  withdraw: (id) => respond(() => {
    const f = mine(id)
    db().feedback = db().feedback.filter((x) => x !== f)
    commit()
  }),
  respond: (id, text) => respond(() => {
    const user = requireUser('farmer', 'admin')
    const f = found(db().feedback.find((x) => x.id === id && canSee(x, user)), 'feedback')
    if (!text.trim()) throw new ServiceError('Write a reply first.')
    const by = user.role === 'admin' ? 'FarmDirect support' : db().farmers.find((x) => x.id === user.farmerId)!.farm
    f.responses.push({ by, role: user.role, text: text.trim(), at: now() })
    commit()
  }),
  setStatus: (id, status) => adminEdit(id, (f) => {
    if (f.status === status) return
    f.status = status
    f.history.push({ status, at: now() })
  }),
  addNote: (id, text) => adminEdit(id, (f, admin) => {
    if (!text.trim()) throw new ServiceError('Write a note first.')
    f.notes.push({ by: admin.name, text: text.trim(), at: now() })
  }),
  assign: (id, staff) => adminEdit(id, (f) => { f.assignee = staff || undefined }),
}
