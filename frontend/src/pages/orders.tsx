import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Button, Confirm, DataTable, Empty, Load, PageHead, Panel, Thumb, Timeline } from '../components/ui'
import { useAct, useAuth, useFeedback, useOrder, useOrders } from '../hooks'
import { date, dateTime, money } from '../lib/format'
import { farmerShare } from '../lib/pricing'
import { ordersPath } from '../lib/roles'
import { services } from '../services'
import { ORDER_STEPS, type Order, type OrderItem, type OrderStatus } from '../types'
import { FeedbackDialog } from './feedback/FeedbackForm'

const nextStep = (o: Order) => ORDER_STEPS[ORDER_STEPS.indexOf(o.status as never) + 1] as OrderStatus | undefined
const actionName: Partial<Record<OrderStatus, string>> = { Confirmed: 'Confirm order', Packed: 'Mark packed', 'Out for delivery': 'Send out', Delivered: 'Mark delivered' }
const useMove = () => useAct(({ id, status }: { id: string; status: OrderStatus }) => services.orders.setStatus(id, status), (a) => `${a.id} is now ${a.status.toLowerCase()}`)

/** One order list for every role. The service decides which orders each person sees. */
export function OrdersPage() {
  const { user } = useAuth()
  const go = useNavigate()
  const move = useMove()
  const base = ordersPath(user!.role)
  const buyer = user!.role === 'customer' || user!.role === 'business'
  const head = <PageHead title="Orders" text={{ customer: 'Follow a delivery, or review what has arrived.', farmer: 'Confirm new orders, then move them along as you pack and send.', business: 'Every order your business has placed.', admin: 'Every order across the marketplace.' }[user!.role]} />
  return (
    <div className={user!.role === 'customer' ? 'wrap page' : ''}>
      {head}
      <Load q={useOrders()}>{(orders) => orders.length === 0 ? <Empty title="No orders yet" text="Orders appear here as soon as they are placed." /> : user!.role === 'customer' ? (
        <div className="order-cards">{orders.map((o) => (
          <Link key={o.id} to={`${base}/${o.id}`} className="order-card">
            <div className="thumbs">{o.items.slice(0, 3).map((i) => <Thumb key={i.productId} art={i.art} />)}</div>
            <div><h3>{o.items.map((i) => i.name).join(', ')}</h3><p className="muted">{o.farmName}, {date(o.createdAt)}</p></div>
            <div className="end"><b>{money(o.totalPaise)}</b><Badge>{o.status}</Badge></div>
          </Link>
        ))}</div>
      ) : (
        <DataTable rows={orders} onRow={(o) => go(`${base}/${o.id}`)} empty="No orders match" search={(o) => `${o.id} ${o.buyerName} ${o.farmName} ${o.city} ${o.items.map((i) => i.name).join(' ')}`}
          filters={[{ label: 'Status', options: [...ORDER_STEPS, 'Cancelled'], test: (o, v) => o.status === v }, ...(buyer ? [] : [{ label: 'Buyer', options: ['Customer', 'Business'], test: (o: Order, v: string) => o.buyerRole === v.toLowerCase() }])]}
          columns={[
            { head: 'Order', cell: (o) => <Link to={`${base}/${o.id}`}><b>{o.id}</b></Link>, sort: (o) => o.id },
            { head: 'Date', cell: (o) => date(o.createdAt), sort: (o) => o.createdAt },
            ...(buyer ? [] : [{ head: 'Buyer', cell: (o: Order) => <>{o.buyerName}<small>{o.city}</small></>, sort: (o: Order) => o.buyerName }]),
            ...(user!.role === 'farmer' ? [] : [{ head: 'Farm', cell: (o: Order) => o.farmName, sort: (o: Order) => o.farmName }]),
            { head: 'Items', cell: (o) => o.items.map((i) => `${i.qty} × ${i.name}`).join(', ') },
            { head: 'Total', num: true, cell: (o) => money(o.totalPaise), sort: (o) => o.totalPaise },
            { head: 'Status', cell: (o) => <Badge>{o.status}</Badge>, sort: (o) => ORDER_STEPS.indexOf(o.status as never) },
            ...(buyer ? [] : [{ head: 'Next step', cell: (o: Order) => { const n = o.status !== 'Cancelled' && nextStep(o); return n ? <Button small kind="quiet" disabled={move.isPending} onClick={() => move.mutate({ id: o.id, status: n })}>{actionName[n]}</Button> : null } }]),
          ]} />
      )}</Load>
    </div>
  )
}

export function OrderPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  return <div className={user!.role === 'customer' ? 'wrap page' : ''}><Load q={useOrder(id)}>{(o) => <Detail o={o} />}</Load></div>
}

function Detail({ o }: { o: Order }) {
  const { user } = useAuth()
  const feedback = useFeedback()
  const move = useMove()
  const [cancelling, setCancelling] = useState(false)
  const [writing, setWriting] = useState<{ kind: 'review' | 'complaint'; item?: OrderItem } | null>(null)
  const buyer = user!.role === 'customer' || user!.role === 'business'
  const next = o.status === 'Cancelled' ? undefined : nextStep(o)
  const canCancel = o.status === 'Placed' || (!buyer && o.status === 'Confirmed')
  const reviewed = (productId: string) => feedback.data?.some((f) => f.kind === 'review' && f.orderId === o.id && f.productId === productId)
  const steps = o.status === 'Cancelled' ? o.history.map((h) => ({ label: h.status, time: dateTime(h.at) }))
    : ORDER_STEPS.map((s) => { const h = o.history.find((x) => x.status === s); return { label: s, time: h && dateTime(h.at) } })
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to={ordersPath(user!.role)}>Orders</Link> / {o.id}</nav>
      <PageHead title={`Order ${o.id}`} text={`${o.farmName}, placed ${date(o.createdAt)}`}>
        {!buyer && next && <Button busy={move.isPending} onClick={() => move.mutate({ id: o.id, status: next })}>{actionName[next]}</Button>}
        {canCancel && <Button kind="quiet" onClick={() => setCancelling(true)}>Cancel order</Button>}
        {buyer && o.status !== 'Placed' && <Button kind="quiet" onClick={() => setWriting({ kind: 'complaint' })}>Report a problem</Button>}
      </PageHead>
      <div className="split">
        <div>
          <Panel title="Items"><ul className="lines">{o.items.map((i) => (
            <li key={i.productId}>
              <Thumb art={i.art} /><div><b>{i.name}</b><span className="muted">{i.qty} × {money(i.pricePaise)} / {i.unit}</span></div>
              {buyer && o.status === 'Delivered' && feedback.data && (reviewed(i.productId) ? <span className="muted">Reviewed</span> : <Button small kind="quiet" onClick={() => setWriting({ kind: 'review', item: i })}>Write a review</Button>)}
              <b className="sum">{money(i.qty * i.pricePaise)}</b>
            </li>
          ))}</ul>
            <dl className="sums"><div><dt>Produce</dt><dd>{money(o.subtotalPaise)}</dd></div><div><dt>Delivery</dt><dd>{o.deliveryPaise ? money(o.deliveryPaise) : 'Free'}</dd></div><div className="total"><dt>Total</dt><dd>{money(o.totalPaise)}</dd></div>
              {user!.role === 'farmer' && <div><dt>Your share after the 8% fee</dt><dd>{money(farmerShare(o.subtotalPaise))}</dd></div>}</dl>
          </Panel>
          <Panel title="Delivery and payment"><p>{o.buyerName}<br />{o.address}, {o.city}</p><p className="row">{o.payment.method} <Badge>{o.payment.status}</Badge></p></Panel>
        </div>
        <Panel title="Progress" aside={<Badge>{o.status}</Badge>}><Timeline steps={steps} /></Panel>
      </div>
      {cancelling && <Confirm title={`Cancel ${o.id}?`} text="The produce goes back into stock and the simulated payment is marked as refunded. This cannot be undone." action="Cancel this order" busy={move.isPending} onClose={() => setCancelling(false)} onConfirm={() => move.mutate({ id: o.id, status: 'Cancelled' }, { onSettled: () => setCancelling(false) })} />}
      {writing && <FeedbackDialog kind={writing.kind} order={o} item={writing.item} onClose={() => setWriting(null)} />}
    </>
  )
}
