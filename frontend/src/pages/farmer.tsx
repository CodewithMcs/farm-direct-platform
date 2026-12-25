import { Boxes, Download, IndianRupee, PackageOpen, Pencil, Plus, ShoppingBag, Star, Wallet } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { DayBadge } from '../components/DayBadge'
import { dayFromNow } from '../components/SlotPicker'
import { Bars, Columns, Split } from '../components/charts'
import { ART_OPTIONS } from '../components/ProduceArt'
import { Badge, Button, Confirm, DataTable, Dialog, Empty, Field, Kpis, Load, PageHead, Panel, Thumb } from '../components/ui'
import { useAct, useAgreements, useAuth, useFeedback, useHarvests, useMyProducts, useOrders, usePayouts } from '../hooks'
import { downloadCsv } from '../lib/csv'
import { ago, amount, date, DAY, money, moneyShort, plural, toPaise } from '../lib/format'
import { PAYOUT_HEAD, payoutRow } from '../lib/payouts'
import { farmerShare, PLATFORM_FEE } from '../lib/pricing'
import { average, change, last4, reviewsOf, totals, weekly } from '../lib/stats'
import { check, harvestSchema, productSchema, type Errors } from '../schemas'
import { services } from '../services'
import { CATEGORIES, type Harvest, type Order, type Payout, type ProductInput, type ProductView } from '../types'
import { AgreementCard } from './agreements'

const share = (o: Order) => farmerShare(o.subtotalPaise)
const sold = (orders: Order[], role: Order['buyerRole']) => orders.filter((o) => o.buyerRole === role && o.status !== 'Cancelled').reduce((s, o) => s + o.subtotalPaise, 0)
const stockState = (p: ProductView) => (p.stock === 0 ? 'Sold out' : p.stock <= p.lowAt ? 'Low stock' : 'In stock')

export function Overview() {
  const { user } = useAuth()
  const products = useMyProducts()
  const feedback = useFeedback()
  return (
    <>
      <PageHead title={`Vanakkam, ${user!.name.split(' ')[0]}`} text="Here is how the farm is doing."><Link className="btn primary" to="produce"><Plus size={18} aria-hidden />Add produce</Link></PageHead>
      <Load q={useOrders()}>{(orders) => {
        const earned = weekly(orders, share)
        const counts = weekly(orders, () => 1)
        const todo = orders.filter((o) => !['Delivered', 'Cancelled', 'Out for delivery'].includes(o.status))
        const reviews = reviewsOf(feedback.data ?? [])
        const low = (products.data ?? []).filter((p) => p.active && p.stock <= p.lowAt)
        return (
          <>
            <Kpis items={[
              { label: 'Earned in 4 weeks', value: moneyShort(last4(earned)), icon: IndianRupee, change: change(earned), trend: earned.map((x) => x.value) },
              { label: 'Orders in 4 weeks', value: String(last4(counts)), icon: ShoppingBag, change: change(counts), trend: counts.map((x) => x.value) },
              { label: 'To pack', value: String(todo.length), icon: PackageOpen, note: `${todo.filter((o) => o.status === 'Placed').length} not confirmed yet` },
              { label: 'Rating', value: reviews.length ? average(reviews.map((r) => r.rating)).toFixed(1) : 'None', icon: Star, note: `From ${reviews.length} reviews` },
            ]} />
            <div className="panels wide-first">
              <Panel title="Earnings per week"><Columns title="Earnings per week" data={earned} format={money} short={moneyShort} /></Panel>
              <Panel title="Best sellers"><Bars format={moneyShort} data={totals(orders.filter((o) => o.status !== 'Cancelled').flatMap((o) => o.items), (i) => i.name, (i) => i.qty * i.pricePaise).slice(0, 5)} /></Panel>
            </div>
            <div className="panels three">
              <Panel title="Orders to pack" aside={<Link to="orders">All orders</Link>}>{todo.length ? <ul className="lines">{todo.slice(0, 5).map((o) => (
                <li key={o.id}><Thumb art={o.items[0].art} /><div><Link to={`orders/${o.id}`}><b>{o.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</b></Link><span className="muted">{o.buyerName}, {o.city}</span></div><Badge>{o.status}</Badge></li>
              ))}</ul> : <p className="muted">Everything is packed.</p>}</Panel>
              <Panel title="Who buys from you"><Split title="Sales by buyer" format={moneyShort} parts={[{ label: 'Businesses', value: sold(orders, 'business') }, { label: 'Customers', value: sold(orders, 'customer') }]} /></Panel>
              <Panel title="Running low" aside={<Link to="produce">All stock</Link>}>{low.length ? <ul className="lines">{low.map((p) => <li key={p.id}><Thumb art={p.art} /><div><b>{p.name}</b><span className="muted">{amount(p.stock, p.unit)} left</span></div><Badge>{stockState(p)}</Badge></li>)}</ul> : <p className="muted">All produce is well stocked.</p>}</Panel>
            </div>
          </>
        )
      }}</Load>
    </>
  )
}

export function Produce() {
  const [editing, setEditing] = useState<ProductView | 'new' | null>(null)
  const setActive = useAct((p: ProductView) => services.products.setActive(p.id, !p.active), (p) => `${p.name} is ${p.active ? 'paused' : 'on sale again'}`)
  return (
    <>
      <PageHead title="Produce and stock" text="Change a stock number here and buyers see it straight away."><Button icon={Plus} onClick={() => setEditing('new')}>Add produce</Button></PageHead>
      <Load q={useMyProducts()}>{(products) => <Panel><DataTable rows={products} search={(p) => `${p.name} ${p.category}`} empty="No produce matches"
        filters={[{ label: 'Stock', options: ['In stock', 'Low stock', 'Sold out'], test: (p, v) => stockState(p) === v }, { label: 'Category', options: CATEGORIES, test: (p, v) => p.category === v }]}
        columns={[
          { head: 'Produce', cell: (p) => <span className="cell-pic"><Thumb art={p.art} /><b>{p.name}</b></span>, sort: (p) => p.name },
          { head: 'Harvested', cell: (p) => ago(p.harvested), sort: (p) => p.harvested },
          { head: 'Price', num: true, cell: (p) => <>{money(p.pricePaise)}<small>per {p.unit}</small></>, sort: (p) => p.pricePaise },
          { head: 'Bulk', num: true, cell: (p) => <>{money(p.bulkPricePaise)}<small>from {p.bulkMin}</small></>, sort: (p) => p.bulkPricePaise },
          { head: 'Stock', cell: (p) => <StockCell key={p.stock} p={p} />, sort: (p) => p.stock },
          { head: 'Status', cell: (p) => <Badge>{p.active ? stockState(p) : 'Paused'}</Badge>, sort: (p) => stockState(p) },
          { head: 'Actions', cell: (p) => <span className="row"><Button small kind="quiet" icon={Pencil} onClick={() => setEditing(p)}>Edit</Button><Button small kind="quiet" onClick={() => setActive.mutate(p)}>{p.active ? 'Pause' : 'Resume'}</Button></span> },
        ]} /></Panel>}</Load>
      {editing && <ProductDialog p={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  )
}
function StockCell({ p }: { p: ProductView }) {
  const [value, setValue] = useState(String(p.stock))
  const save = useAct((n: number) => services.inventory.setStock(p.id, n), (n) => `${p.name}: ${n} in stock`)
  const changed = value !== String(p.stock)
  return (
    <form className="stock" onSubmit={(e) => { e.preventDefault(); if (value) save.mutate(Number(value)) }}>
      <input inputMode="numeric" aria-label={`Stock of ${p.name}`} value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))} />
      {changed && <Button small type="submit" busy={save.isPending}>Save</Button>}
    </form>
  )
}

function ProductDialog({ p, onClose }: { p?: ProductView; onClose: () => void }) {
  const [f, setF] = useState({
    name: p?.name ?? '', category: p?.category ?? CATEGORIES[0], art: p?.art ?? 'tomato', unit: p?.unit ?? 'kg', price: p ? String(p.pricePaise / 100) : '', bulkPrice: p ? String(p.bulkPricePaise / 100) : '',
    bulkMin: String(p?.bulkMin ?? 20), stock: String(p?.stock ?? ''), lowAt: String(p?.lowAt ?? 10), organic: p?.organic ?? false, about: p?.about ?? '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const save = useAct((input: ProductInput) => services.products.save(input, p?.id), p ? 'Changes saved' : 'Produce added to your shop')
  const input = (key: 'name' | 'unit' | 'price' | 'bulkPrice' | 'bulkMin' | 'stock' | 'lowAt', label: string, mode?: 'decimal' | 'numeric') => (
    <Field label={label} error={errors[key]}><input inputMode={mode} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} /></Field>
  )
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = check(productSchema, f)
    if (!r.ok) return setErrors(r.errors)
    const { price, bulkPrice, ...rest } = r.data
    save.mutate({ ...rest, pricePaise: toPaise(price), bulkPricePaise: toPaise(bulkPrice) }, { onSuccess: onClose })
  }
  return (
    <Dialog title={p ? `Edit ${p.name}` : 'Add produce'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {input('name', 'Name')}
        <div className="two">
          <Field label="Category"><select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as typeof f.category })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>{input('unit', 'Sold by')}
          {input('price', 'Price in ₹', 'decimal')}{input('bulkPrice', 'Bulk price in ₹', 'decimal')}{input('bulkMin', 'Bulk price starts at', 'numeric')}{input('stock', 'Stock', 'numeric')}{input('lowAt', 'Warn me below', 'numeric')}
          <label className="toggle"><input type="checkbox" checked={f.organic} onChange={(e) => setF({ ...f, organic: e.target.checked })} />Organically grown</label>
        </div>
        <fieldset className="pics"><legend>Picture</legend>{ART_OPTIONS.map((a) => <label key={a} className={f.art === a ? 'on' : ''}><input type="radio" name="art" aria-label={a} checked={f.art === a} onChange={() => setF({ ...f, art: a })} /><Thumb art={a} /></label>)}</fieldset>
        <Field label="Description" error={errors.about}><textarea rows={3} value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Field>
        <div className="row end"><Button kind="quiet" onClick={onClose}>Not now</Button><Button type="submit" busy={save.isPending}>{p ? 'Save changes' : 'Add produce'}</Button></div>
      </form>
    </Dialog>
  )
}

export function Prices() {
  return (
    <>
      <PageHead title="Price requests" text="Businesses offer a price for a regular weekly quantity. Accept it, or name your own." />
      <Load q={useAgreements()}>{(list) => list.length ? <div className="deals">{list.map((a) => <AgreementCard key={a.id} a={a} />)}</div> : <Empty title="No price requests" text="Businesses can send you an offer from any product page they buy in bulk." />}</Load>
    </>
  )
}

export function Harvests() {
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<Harvest | null>(null)
  const { user } = useAuth()
  const remove = useAct((id: string) => services.inventory.removeHarvest(id), 'Harvest removed from your plan')
  return (
    <>
      <PageHead title="Harvest plan" text="Buyers see these dates on your products, so they know when to come back."><Button icon={Plus} onClick={() => setAdding(true)}>Plan a harvest</Button></PageHead>
      <Load q={useHarvests()}>{(all) => {
        const own = all.filter((h) => h.farmerId === user!.farmerId)
        return own.length ? (
          <ul className="agenda">{own.map((h) => (
            <li key={h.id}><DayBadge iso={h.date} /><Thumb art={h.art} /><div><b>{h.productName}</b><span className="muted">About {amount(h.qty, h.unit)}, in {plural(Math.max(1, Math.ceil((+new Date(h.date) - Date.now()) / DAY)), 'day')}</span></div><Button small kind="quiet" onClick={() => setRemoving(h)}>Remove</Button></li>
          ))}</ul>
        ) : <Empty title="No harvests planned" text="Add the next picking date so buyers know what is coming."><Button onClick={() => setAdding(true)}>Plan a harvest</Button></Empty>
      }}</Load>
      {adding && <HarvestDialog onClose={() => setAdding(false)} />}
      {removing && <Confirm title={`Remove ${removing.productName}?`} text="Buyers will no longer see this harvest date." action="Remove harvest" busy={remove.isPending} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate(removing.id, { onSettled: () => setRemoving(null) })} />}
    </>
  )
}

function HarvestDialog({ onClose }: { onClose: () => void }) {
  const products = useMyProducts()
  const [f, setF] = useState({ productId: '', date: '', qty: '' })
  const [errors, setErrors] = useState<Errors>({})
  const save = useAct((a: { productId: string; date: string; qty: number }) => services.inventory.addHarvest(a.productId, new Date(`${a.date}T12:00:00`).toISOString(), a.qty), 'Harvest added to your plan')
  const unit = products.data?.find((p) => p.id === f.productId)?.unit
  const submit = (e: FormEvent) => { e.preventDefault(); const r = check(harvestSchema, f); if (r.ok) save.mutate(r.data, { onSuccess: onClose }); else setErrors(r.errors) }
  return (
    <Dialog title="Plan a harvest" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Field label="Produce" error={errors.productId}><select value={f.productId} onChange={(e) => setF({ ...f, productId: e.target.value })}><option value="">Choose produce</option>{products.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <div className="two"><Field label="Picking date" error={errors.date}><input type="date" min={dayFromNow(1).slice(0, 10)} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field><Field label={`Expected quantity${unit ? ` (${unit})` : ''}`} error={errors.qty}><input inputMode="numeric" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field></div>
        <div className="row end"><Button kind="quiet" onClick={onClose}>Not now</Button><Button type="submit" busy={save.isPending}>Add harvest</Button></div>
      </form>
    </Dialog>
  )
}

export function Earnings() {
  const payouts = usePayouts()
  return (
    <>
      <PageHead title="Earnings and payouts" text={`You keep ${100 - PLATFORM_FEE * 100}% of the produce price. Payouts here are simulated.`} />
      <Load q={useOrders()}>{(orders) => <Load q={payouts}>{(rows) => {
        const total = (xs: Payout[], key: 'netPaise' | 'feePaise' = 'netPaise') => xs.reduce((s, x) => s + x[key], 0)
        const paid = rows.filter((x) => x.status === 'Simulated paid')
        const upcoming = rows.filter((x) => x.status === 'Upcoming')
        const inProgress = orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled')
        const points = weekly(orders.filter((o) => o.status === 'Delivered'), share)
        return (
          <>
            <Kpis items={[
              { label: 'Paid out', value: moneyShort(total(paid)), icon: Wallet, note: plural(paid.length, 'weekly payout') },
              { label: 'Upcoming', value: moneyShort(total(upcoming)), icon: IndianRupee, note: upcoming.length ? `Next on ${date(upcoming[upcoming.length - 1].payOn)}` : 'Nothing waiting' },
              { label: 'Still to deliver', value: moneyShort(inProgress.reduce((s, o) => s + share(o), 0)), icon: PackageOpen, note: plural(inProgress.length, 'order') },
              { label: 'Platform fee', value: moneyShort(total(rows, 'feePaise')), icon: Boxes, note: `${PLATFORM_FEE * 100}% of produce sold` },
            ]} />
            <Panel title="Delivered earnings per week"><Columns title="Delivered earnings per week" data={points} format={money} short={moneyShort} /></Panel>
            <Panel title="Payouts" aside={<Button small kind="quiet" icon={Download} onClick={() => downloadCsv('payouts', PAYOUT_HEAD, rows.map(payoutRow))}>Export CSV</Button>}><DataTable rows={rows} filters={[{ label: 'Status', options: ['Simulated paid', 'Upcoming'], test: (x, v) => x.status === v }]} empty="No payouts yet" columns={[
              { head: 'Week from', cell: (x) => <b>{date(x.weekStart)}</b>, sort: (x) => x.weekStart }, { head: 'Orders', num: true, cell: (x) => x.orders, sort: (x) => x.orders },
              { head: 'Sold for', num: true, cell: (x) => money(x.soldPaise), sort: (x) => x.soldPaise }, { head: 'Fee', num: true, cell: (x) => money(x.feePaise), sort: (x) => x.feePaise }, { head: 'You earn', num: true, cell: (x) => <b>{money(x.netPaise)}</b>, sort: (x) => x.netPaise },
              { head: 'Pay date', cell: (x) => date(x.payOn), sort: (x) => x.payOn }, { head: 'Status', cell: (x) => <Badge>{x.status}</Badge> },
            ]} /></Panel>
          </>
        )
      }}</Load>}</Load>
    </>
  )
}
