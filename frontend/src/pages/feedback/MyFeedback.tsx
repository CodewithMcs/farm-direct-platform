import { useState } from 'react'
import { Badge, Button, Confirm, Dialog, Empty, Load, PageHead, Panel, Thumb } from '../../components/ui'
import { useAct, useAuth, useFeedback, useOrders } from '../../hooks'
import { date } from '../../lib/format'
import { services } from '../../services'
import type { Feedback, Order, OrderItem } from '../../types'
import { FeedbackDialog } from './FeedbackForm'
import { FeedbackStory, kindLabel, ReviewCard } from './shared'

/** Feedback for customers and business buyers: what is waiting for a review, and what they have sent. */
export function MyFeedback() {
  const { user } = useAuth()
  const orders = useOrders()
  const [form, setForm] = useState<{ kind: Feedback['kind']; order?: Order; item?: OrderItem; edit?: Feedback } | null>(null)
  const [viewing, setViewing] = useState<Feedback | null>(null)
  const [removing, setRemoving] = useState<Feedback | null>(null)
  const [tab, setTab] = useState<'all' | Feedback['kind']>('all')
  const withdraw = useAct((id: string) => services.feedback.withdraw(id), 'Feedback withdrawn')
  return (
    <div className={user!.role === 'customer' ? 'wrap page' : ''}>
      <PageHead title="Feedback" text="Review what you bought, tell us how the platform is doing, or report a problem."><Button onClick={() => setForm({ kind: 'platform' })}>Rate FarmDirect</Button><Button kind="quiet" onClick={() => setForm({ kind: 'complaint' })}>Report a problem</Button></PageHead>
      <Load q={useFeedback()}>{(items) => {
        const waiting = (orders.data ?? []).filter((o) => o.status === 'Delivered').flatMap((order) => order.items.map((item) => ({ order, item })))
          .filter(({ order, item }) => !items.some((f) => f.kind === 'review' && f.orderId === order.id && f.productId === item.productId)).slice(0, 4)
        const shown = items.filter((f) => tab === 'all' || f.kind === tab)
        return (
          <>
            {waiting.length > 0 && <Panel title="Waiting for your review"><ul className="lines">{waiting.map(({ order, item }) => (
              <li key={order.id + item.productId}><Thumb art={item.art} /><div><b>{item.name}</b><span className="muted">{order.farmName}, {date(order.createdAt)}</span></div><Button small kind="quiet" onClick={() => setForm({ kind: 'review', order, item })}>Write a review</Button></li>
            ))}</ul></Panel>}
            <div className="chips" role="group" aria-label="Show">{(['all', 'review', 'complaint', 'platform'] as const).map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{{ all: 'Everything', review: 'Reviews', complaint: 'Complaints', platform: 'Platform' }[t]}</button>)}</div>
            {shown.length === 0 ? <Empty title="Nothing here yet" text="Feedback you send will be listed here with its status." /> : <div className="reviews">{shown.map((f) => (
              <ReviewCard key={f.id} f={f}>
                <footer><Badge>{f.status}</Badge><span className="muted">{kindLabel[f.kind]}</span><Button small kind="quiet" onClick={() => setViewing(f)}>Track</Button>
                  {f.status === 'New' && <><Button small kind="quiet" onClick={() => setForm({ kind: f.kind, edit: f })}>Edit</Button><Button small kind="quiet" onClick={() => setRemoving(f)}>Withdraw</Button></>}</footer>
              </ReviewCard>
            ))}</div>}
          </>
        )
      }}</Load>
      {form && <FeedbackDialog {...form} onClose={() => setForm(null)} />}
      {viewing && <Dialog title={viewing.id} onClose={() => setViewing(null)}><FeedbackStory f={viewing} /></Dialog>}
      {removing && <Confirm title="Withdraw this feedback?" text="It will be removed and nobody will see it. This cannot be undone." action="Withdraw feedback" busy={withdraw.isPending} onClose={() => setRemoving(null)} onConfirm={() => withdraw.mutate(removing.id, { onSettled: () => setRemoving(null) })} />}
    </div>
  )
}
