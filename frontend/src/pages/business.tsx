import { Handshake, IndianRupee, PiggyBank, Repeat, Scale, ShoppingBasket, Truck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { DayBadge } from '../components/DayBadge'
import { Bars, Columns } from '../components/charts'
import { Logo } from '../layouts/shared'
import { Badge, Button, DataTable, Dialog, Empty, Field, Kpis, Load, PageHead, Panel, Stars, Thumb } from '../components/ui'
import { useAct, useAgreements, useAuth, useCart, useOrders, useProducts, useRecurring, useToast } from '../hooks'
import { ago, amount, date, money, moneyShort, toPaise } from '../lib/format'
import { change, last4, totals, weekly } from '../lib/stats'
import { dueDate } from '../lib/pricing'
import { check, offerSchema, type Errors } from '../schemas'
import { services } from '../services'
import { CATEGORIES, type Every, type Order, type ProductView } from '../types'
import { AgreementCard } from './agreements'
import { MoveDelivery } from './orders'

export function Overview() {
  const { user } = useAuth()
  const agreements = useAgreements()
  const recurring = useRecurring()
  const products = useProducts()
  return (
    <>
      <PageHead title={user!.name} text="Your buying at a glance."><Link className="btn primary" to="source">Open the catalogue</Link></PageHead>
      <Load q={useOrders()}>{(orders) => {
        const spend = weekly(orders, (o) => o.totalPaise)
        const live = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status))
        const good = orders.filter((o) => o.status !== 'Cancelled')
        const saved = good.flatMap((o) => o.items).reduce((s, i) => { const p = products.data?.find((x) => x.id === i.productId); return s + (p ? Math.max(0, p.pricePaise - i.pricePaise) * i.qty : 0) }, 0)
        const deals = agreements.data?.filter((a) => a.status === 'Accepted').length ?? 0
        const next = recurring.data?.filter((r) => r.active).sort((a, b) => a.next.localeCompare(b.next)) ?? []
        return (
          <>
            <Kpis items={[
              { label: 'Spent in 4 weeks', value: moneyShort(last4(spend)), icon: IndianRupee, change: change(spend), trend: spend.map((x) => x.value) }, { label: 'On the way', value: String(live.length), icon: Truck, note: 'Orders not delivered yet' },
              { label: 'Saved on list price', value: moneyShort(saved), icon: PiggyBank, note: 'Bulk and agreed prices' }, { label: 'Agreed prices', value: String(deals), icon: Handshake, note: 'Applied at checkout' },
            ]} />
            <div className="panels wide-first">
              <Panel title="Spending per week"><Columns title="Spending per week" data={spend} format={money} short={moneyShort} /></Panel>
              <Panel title="Spending by farm"><Bars format={moneyShort} data={totals(good, (o) => o.farmName, (o) => o.totalPaise)} /></Panel>
            </div>
            <div className="panels">
              <Panel title="On the way" aside={<Link to="orders">All orders</Link>}>{live.length ? <ul className="lines">{live.map((o) => <li key={o.id}><Thumb art={o.items[0].art} /><div><Link to={`orders/${o.id}`}><b>{o.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</b></Link><span className="muted">{o.farmName}</span></div><Badge>{o.status}</Badge></li>)}</ul> : <p className="muted">Nothing is on the way.</p>}</Panel>
              <Panel title="Next recurring orders" aside={<Link to="recurring">Manage</Link>}>{next.length ? <ul className="lines">{next.map((r) => <li key={r.id}><Thumb art={r.art} /><div><b>{r.qty} × {r.productName}</b><span className="muted">{date(r.next)}</span></div></li>)}</ul> : <p className="muted">No recurring orders are active.</p>}</Panel>
            </div>
          </>
        )
      }}</Load>
    </>
  )
}

export function Source() {
  const cart = useCart()
  const toast = useToast()
  const [picked, setPicked] = useState<string[]>([])
  const [comparing, setComparing] = useState(false)
  const [asking, setAsking] = useState<ProductView | null>(null)
  const [repeating, setRepeating] = useState<ProductView | null>(null)
  const toggle = (id: string) => {
    if (!picked.includes(id) && picked.length === 3) return toast('Compare up to three items at a time', true)
    setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])
  }
  return (
    <>
      <PageHead title="Wholesale catalogue" text="Bulk prices from every farm. Tick two or three to compare them."><Button icon={Scale} kind="quiet" disabled={picked.length < 2} onClick={() => setComparing(true)}>Compare {picked.length || ''}</Button><Link className="btn primary" to="/cart"><ShoppingBasket size={18} aria-hidden />Cart {cart.count > 0 && `(${cart.count})`}</Link></PageHead>
      <Load q={useProducts()}>{(products) => (
        <>
          <Panel><DataTable rows={products} search={(p) => `${p.name} ${p.farmer.farm} ${p.farmer.district}`} empty="No produce matches"
            filters={[{ label: 'Category', options: CATEGORIES, test: (p, v) => p.category === v }, { label: 'Farm', options: [...new Set(products.map((p) => p.farmer.farm))], test: (p, v) => p.farmer.farm === v }, { label: 'Stock', options: ['Enough for bulk'], test: (p) => p.stock >= p.bulkMin }]}
            columns={[
              { head: 'Compare', cell: (p) => <label className="toggle bare"><input type="checkbox" aria-label={`Compare ${p.name}`} checked={picked.includes(p.id)} onChange={() => toggle(p.id)} /></label> },
              { head: 'Produce', cell: (p) => <span className="cell-pic"><Thumb art={p.art} /><span><Link to={`/product/${p.id}`}><b>{p.name}</b></Link><small>{p.farmer.farm}</small></span></span>, sort: (p) => p.name },
              { head: 'Rating', cell: (p) => <Stars value={p.rating} count={p.ratingCount} />, sort: (p) => p.rating },
              { head: 'List', num: true, cell: (p) => <>{money(p.pricePaise)}<small>per {p.unit}</small></>, sort: (p) => p.pricePaise },
              { head: 'Bulk', num: true, cell: (p) => <><b>{money(p.bulkPricePaise)}</b><small>from {p.bulkMin}</small></>, sort: (p) => p.bulkPricePaise },
              { head: 'Stock', num: true, cell: (p) => p.stock || <Badge>Sold out</Badge>, sort: (p) => p.stock },
              { head: 'Actions', cell: (p) => <span className="row"><Button small disabled={p.stock < p.bulkMin} title={p.stock < p.bulkMin ? 'Not enough stock for a bulk order' : undefined} onClick={() => { cart.add(p.id, p.bulkMin, p.stock); toast(`${p.bulkMin} × ${p.name} added to your cart`) }}>Add {p.bulkMin}</Button><Button small kind="quiet" onClick={() => setAsking(p)}>Ask for a price</Button><Button small kind="quiet" onClick={() => setRepeating(p)}>Repeat</Button></span> },
            ]} /></Panel>
          {comparing && <Compare items={products.filter((p) => picked.includes(p.id))} onClose={() => setComparing(false)} />}
        </>
      )}</Load>
      {asking && <OfferDialog p={asking} onClose={() => setAsking(null)} />}
      {repeating && <RepeatDialog p={repeating} onClose={() => setRepeating(null)} />}
    </>
  )
}

function Compare({ items, onClose }: { items: ProductView[]; onClose: () => void }) {
  const cheapest = Math.min(...items.map((p) => p.bulkPricePaise / p.pricePaise))
  const rows: [string, (p: ProductView) => React.ReactNode][] = [
    ['Farm', (p) => p.farmer.farm], ['District', (p) => p.farmer.district], ['Verified', (p) => (p.farmer.verified ? 'Yes' : 'No')], ['Unit', (p) => p.unit], ['List price', (p) => money(p.pricePaise)],
    ['Bulk price', (p) => <b>{money(p.bulkPricePaise)}</b>], ['Bulk saving', (p) => <>{Math.round((1 - p.bulkPricePaise / p.pricePaise) * 100)}%{p.bulkPricePaise / p.pricePaise === cheapest && <small>Largest saving</small>}</>],
    ['Bulk from', (p) => p.bulkMin], ['Stock', (p) => p.stock], ['Rating', (p) => <Stars value={p.rating} count={p.ratingCount} />], ['Organic', (p) => (p.organic ? 'Yes' : 'No')], ['Harvested', (p) => ago(p.harvested)],
  ]
  return (
    <Dialog wide title="Compare produce" onClose={onClose}>
      <div className="scroll"><table className="compare"><thead><tr><td />{items.map((p) => <th key={p.id}><Thumb art={p.art} />{p.name}</th>)}</tr></thead><tbody>{rows.map(([label, cell]) => <tr key={label}><th scope="row">{label}</th>{items.map((p) => <td key={p.id}>{cell(p)}</td>)}</tr>)}</tbody></table></div>
    </Dialog>
  )
}

function OfferDialog({ p, onClose }: { p: ProductView; onClose: () => void }) {
  const [f, setF] = useState({ qty: String(p.bulkMin), offer: '', note: '' })
  const [errors, setErrors] = useState<Errors>({})
  const send = useAct((a: { qty: number; offer: number }) => services.pricing.request(p.id, a.qty, toPaise(a.offer), f.note.trim()), `Offer sent to ${p.farmer.farm}`)
  const submit = (e: FormEvent) => { e.preventDefault(); const r = check(offerSchema, f); if (r.ok) send.mutate(r.data, { onSuccess: onClose }); else setErrors(r.errors) }
  return (
    <Dialog title={`Ask for a price on ${p.name}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="muted">{p.farmer.farm} sells this at {money(p.pricePaise)}, or {money(p.bulkPricePaise)} from {p.bulkMin}.</p>
        <div className="two"><Field label={`Quantity each week (${p.unit})`} error={errors.qty}><input inputMode="numeric" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field><Field label={`Price you want per ${p.unit}, in ₹`} error={errors.offer}><input inputMode="decimal" value={f.offer} onChange={(e) => setF({ ...f, offer: e.target.value })} /></Field></div>
        <Field label="Note to the farmer (optional)"><textarea rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        <div className="row end"><Button kind="quiet" onClick={onClose}>Not now</Button><Button type="submit" busy={send.isPending}>Send offer</Button></div>
      </form>
    </Dialog>
  )
}
function RepeatDialog({ p, onClose }: { p: ProductView; onClose: () => void }) {
  const [qty, setQty] = useState(String(p.bulkMin))
  const [every, setEvery] = useState<Every>('Week')
  const save = useAct(() => services.orders.createRecurring(p.id, Number(qty), every), 'Recurring order saved')
  return (
    <Dialog title={`Repeat an order of ${p.name}`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(undefined, { onSuccess: onClose }) }}>
        <div className="two"><Field label={`Quantity (${p.unit})`}><input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ''))} /></Field><Field label="Every"><select value={every} onChange={(e) => setEvery(e.target.value as Every)}>{(['Week', 'Two weeks', 'Month'] as const).map((x) => <option key={x}>{x}</option>)}</select></Field></div>
        <p className="muted">In demo mode the schedule is saved, but no order is created on the day.</p>
        <div className="row end"><Button kind="quiet" onClick={onClose}>Not now</Button><Button type="submit" busy={save.isPending} disabled={!Number(qty)}>Save recurring order</Button></div>
      </form>
    </Dialog>
  )
}

export function Prices() {
  return (
    <>
      <PageHead title="Price agreements" text="Agreed prices apply by themselves at checkout."><Link className="btn primary" to="/business/source">Ask for a price</Link></PageHead>
      <Load q={useAgreements()}>{(list) => list.length ? <div className="deals">{list.map((a) => <AgreementCard key={a.id} a={a} />)}</div> : <Empty title="No agreements yet" text="Send a farm your weekly quantity and the price you want." />}</Load>
    </>
  )
}

export function Schedule() {
  const [moving, setMoving] = useState<Order | null>(null)
  const recurring = useRecurring()
  return (
    <>
      <PageHead title="Delivery schedule" text="Move a delivery any time before the farm sends it out."><Link className="btn quiet" to="/business/recurring">Recurring orders</Link></PageHead>
      <Load q={useOrders()}>{(orders) => {
        const live = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status)).sort((a, b) => dueDate(a).localeCompare(dueDate(b)))
        const repeats = recurring.data?.filter((r) => r.active).sort((a, b) => a.next.localeCompare(b.next)) ?? []
        return (
          <>
            <h2 className="section">Arriving</h2>
            {live.length ? <ul className="agenda">{live.map((o) => (
              <li key={o.id}><DayBadge iso={dueDate(o)} /><Thumb art={o.items[0].art} /><div><Link to={`/business/orders/${o.id}`}><b>{o.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</b></Link><span className="muted">{o.farmName}{o.slot && `, ${o.slot.window.toLowerCase()}`}</span></div><Badge>{o.status}</Badge>{o.status !== 'Out for delivery' && <Button small kind="quiet" onClick={() => setMoving(o)}>Change</Button>}</li>
            ))}</ul> : <Empty title="Nothing is on its way" text="Orders you place appear here on their delivery day."><Link className="btn primary" to="/business/source">Open the catalogue</Link></Empty>}
            {repeats.length > 0 && <><h2 className="section">Planned repeats</h2><ul className="agenda">{repeats.map((r) => <li key={r.id}><DayBadge iso={r.next} /><Thumb art={r.art} /><div><b>{r.qty} × {r.productName}</b><span className="muted">Every {r.every.toLowerCase()}. Saved only, no order is created in demo mode.</span></div></li>)}</ul></>}
          </>
        )
      }}</Load>
      {moving && <MoveDelivery o={moving} onClose={() => setMoving(null)} />}
    </>
  )
}

export function RecurringOrders() {
  const toggle = useAct((r: { id: string; active: boolean }) => services.orders.setRecurringActive(r.id, !r.active), (r) => (r.active ? 'Recurring order paused' : 'Recurring order active again'))
  return (
    <>
      <PageHead title="Recurring orders" text="In demo mode these are saved but do not create orders on the day."><Link className="btn primary" to="/business/source">Set up another</Link></PageHead>
      <Load q={useRecurring()}>{(rows) => rows.length ? <Panel><DataTable rows={rows} columns={[
        { head: 'Produce', cell: (r) => <span className="cell-pic"><Thumb art={r.art} /><b>{r.productName}</b></span>, sort: (r) => r.productName }, { head: 'Quantity', cell: (r) => amount(r.qty, r.unit) },
        { head: 'Every', cell: (r) => r.every }, { head: 'Next', cell: (r) => (r.active ? date(r.next) : 'Not scheduled'), sort: (r) => r.next }, { head: 'Status', cell: (r) => <Badge>{r.active ? 'Active' : 'Paused'}</Badge> },
        { head: 'Action', cell: (r) => <Button small kind="quiet" onClick={() => toggle.mutate(r)}>{r.active ? 'Pause' : 'Resume'}</Button> },
      ]} /></Panel> : <Empty title="No recurring orders" text="Choose Repeat next to any produce to order it on a schedule."><Repeat size={0} /></Empty>}</Load>
    </>
  )
}

export function Invoices() {
  const [open, setOpen] = useState<Order | null>(null)
  return (
    <>
      <PageHead title="Invoices" text="Sample invoices for your demo orders. They are not valid for tax." />
      <Load q={useOrders()}>{(orders) => <Panel><DataTable rows={orders.filter((o) => o.status !== 'Cancelled')} onRow={setOpen} search={(o) => `${o.id} ${o.farmName}`} empty="No invoices match" columns={[
        { head: 'Invoice', cell: (o) => <button type="button" className="link" onClick={() => setOpen(o)}>{o.id.replace('FD', 'INV')}</button>, sort: (o) => o.id }, { head: 'Date', cell: (o) => date(o.createdAt), sort: (o) => o.createdAt },
        { head: 'Farm', cell: (o) => o.farmName, sort: (o) => o.farmName }, { head: 'Amount', num: true, cell: (o) => money(o.totalPaise), sort: (o) => o.totalPaise }, { head: 'Payment', cell: (o) => <Badge>{o.payment.status}</Badge> },
      ]} /></Panel>}</Load>
      {open && <Dialog title={open.id.replace('FD', 'INV')} onClose={() => setOpen(null)}>
        <div className="invoice">
          <header><Logo /><b>Sample, not a tax invoice</b></header>
          <p>From {open.farmName}<br />To {open.buyerName}, {open.address}, {open.city}<br />{date(open.createdAt)}</p>
          <table><thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Price</th><th className="num">Amount</th></tr></thead><tbody>{open.items.map((i) => <tr key={i.productId}><td>{i.name}</td><td className="num">{i.qty}</td><td className="num">{money(i.pricePaise)}</td><td className="num">{money(i.qty * i.pricePaise)}</td></tr>)}</tbody></table>
          <dl className="sums"><div><dt>Delivery</dt><dd>{open.deliveryPaise ? money(open.deliveryPaise) : 'Free'}</dd></div><div className="total"><dt>Total</dt><dd>{money(open.totalPaise)}</dd></div></dl>
        </div>
        <div className="row end"><Button onClick={() => window.print()}>Print or save as PDF</Button></div>
      </Dialog>}
    </>
  )
}
