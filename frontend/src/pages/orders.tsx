import { RotateCcw, Truck } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SlotPicker, slotText } from '../components/SlotPicker'
import { Badge, Button, Confirm, DataTable, Dialog, Empty, Load, PageHead, Panel, Progress, Thumb, Timeline } from '../components/ui'
import { useAct, useAuth, useCart, useDeliveryTerms, useFeedback, useOrder, useOrders, useProducts, useToast } from '../hooks'
import { date, dateTime, dayFromNow, daysUntil, money, shortDay } from '../lib/format'
import { dueDate, farmerShare } from '../lib/pricing'
import { ordersPath } from '../lib/roles'
import { services } from '../services'
import { ORDER_STEPS, WINDOWS, type Order, type OrderItem, type OrderStatus, type Slot } from '../types'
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
  const head = <PageHead title={user!.role === 'business' ? 'Purchase history' : 'Orders'} text={{ customer: 'Follow a delivery, or review what has arrived.', farmer: 'Confirm new orders, then move them along as you pack and send.', business: 'Every order your business has placed.', admin: 'Every order across the marketplace.' }[user!.role]} />
  return (
    <div className={user!.role === 'customer' ? 'wrap page' : ''}>
      {head}
      <Load q={useOrders()}>{(orders) => orders.length === 0 ? <Empty title="No orders yet" text="Orders appear here as soon as they are placed." /> : user!.role === 'customer' ? (
        <div className="order-cards">{orders.map((o) => (
          <Link key={o.id} to={`${base}/${o.id}`} className="order-card">
            <div className="thumbs">{o.items.slice(0, 3).map((i) => <Thumb key={i.productId} art={i.art} />)}</div>
            <div><h3>{o.items.map((i) => i.name).join(', ')}</h3><p className="muted">{o.farmName}, {date(o.createdAt)}</p>{!['Delivered', 'Cancelled'].includes(o.status) && <><p className="charge"><Truck size={17} aria-hidden />Arriving {o.slot ? slotText(o.slot) : shortDay(dueDate(o))}</p><Progress status={o.status} /></>}</div>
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
  const again = useBuyAgain()
  const [moving, setMoving] = useState(false)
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
        {buyer && o.status === 'Delivered' && <Button icon={RotateCcw} onClick={() => again(o)}>Buy again</Button>}
        {buyer && o.status !== 'Placed' && <Button kind="quiet" onClick={() => setWriting({ kind: 'complaint' })}>Report a problem</Button>}
      </PageHead>
      {o.status !== 'Cancelled' && <Panel><Progress status={o.status} /></Panel>}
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
          <Panel title="Delivery and payment" aside={buyer && ['Placed', 'Confirmed', 'Packed'].includes(o.status) && <Button small kind="quiet" onClick={() => setMoving(true)}>Change delivery</Button>}>{o.status !== 'Cancelled' && <p><b>{o.status === 'Delivered' ? 'Delivery slot was' : 'Arriving'} {o.slot ? slotText(o.slot) : shortDay(dueDate(o))}</b></p>}<p>{o.buyerName}<br />{o.address}, {o.city}</p><p className="row">{o.payment.method} <Badge>{o.payment.status}</Badge></p></Panel>
        </div>
        <Panel title="History" aside={<Badge>{o.status}</Badge>}><Timeline steps={steps} /></Panel>
      </div>
      {cancelling && <Confirm title={`Cancel ${o.id}?`} text="The produce goes back into stock and the simulated payment is marked as refunded. This cannot be undone." action="Cancel this order" busy={move.isPending} onClose={() => setCancelling(false)} onConfirm={() => move.mutate({ id: o.id, status: 'Cancelled' }, { onSettled: () => setCancelling(false) })} />}
      {moving && <MoveDelivery o={o} onClose={() => setMoving(false)} />}
      {writing && <FeedbackDialog kind={writing.kind} order={o} item={writing.item} onClose={() => setWriting(null)} />}
    </>
  )
}

/** Puts everything still on sale from an old order back in the cart. */
export function useBuyAgain() {
  const cart = useCart()
  const products = useProducts()
  const toast = useToast()
  const go = useNavigate()
  return (o: Order) => {
    const ready = o.items.flatMap((i) => { const p = products.data?.find((x) => x.id === i.productId); return p?.stock ? [{ p, qty: i.qty }] : [] })
    if (!ready.length) return toast('Nothing from this order is in stock right now', true)
    ready.forEach(({ p, qty }) => cart.add(p.id, qty, p.stock))
    toast(ready.length < o.items.length ? 'Added what is in stock. The rest is sold out.' : 'Added to your cart')
    go('/cart')
  }
}

export function MoveDelivery({ o, onClose }: { o: Order; onClose: () => void }) {
  const { user } = useAuth()
  const [slot, setSlot] = useState<Slot>({ date: +new Date(dueDate(o)) > Date.now() ? dueDate(o) : dayFromNow(1), window: o.slot?.window ?? WINDOWS[0] })
  const from = Math.max(1, Math.min(daysUntil(dueDate(o)), useDeliveryTerms()?.days ?? 2))
  const save = useAct((s: Slot) => services.deliveries.reschedule(o.id, s), (s) => `Delivery moved to ${slotText(s)}`)
  return (
    <Dialog title={`Change delivery of ${o.id}`} onClose={onClose}>
      <SlotPicker value={slot} onChange={setSlot} from={from} count={user!.role === 'business' ? 21 : 5} />
      <div className="row end"><Button kind="quiet" onClick={onClose}>Not now</Button><Button busy={save.isPending} onClick={() => save.mutate(slot, { onSuccess: onClose })}>Save delivery</Button></div>
    </Dialog>
  )
}
