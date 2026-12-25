import { BadgePercent, Download, Gift, IndianRupee, ShoppingBag, Sprout, Star, Truck, Wallet } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Bars, Columns, Split } from '../components/charts'
import { Badge, Button, Confirm, DataTable, Field, Kpis, Load, PageHead, Panel, Stars, Thumb } from '../components/ui'
import { useAct, useDeliveries, useDeliveryRates, useFarmers, useFeedback, useOrders, usePayments, usePayouts, useProducts, useUsers } from '../hooks'
import { downloadCsv } from '../lib/csv'
import { date, DAY, inDays, money, moneyShort, plural, toPaise } from '../lib/format'
import { PAYOUT_HEAD, payoutRow } from '../lib/payouts'
import { farmerShare, PLATFORM_FEE } from '../lib/pricing'
import { average, change, last4, reviewsOf, totals, weekly } from '../lib/stats'
import { roleName } from '../lib/roles'
import { check, rateSchema, type Errors } from '../schemas'
import { services } from '../services'
import { CATEGORIES, ORDER_STEPS, type DeliveryRate, type DeliveryRates, type Farmer, type Order, type Payout, type ProductView, type User } from '../types'

const soldTo = (orders: Order[], role: Order['buyerRole']) => orders.filter((o) => o.buyerRole === role).reduce((s, o) => s + o.totalPaise, 0)

export function Overview() {
  const farmers = useFarmers()
  const feedback = useFeedback()
  const products = useProducts()
  return (
    <>
      <PageHead title="Marketplace overview" text="Worked out live from the orders and feedback on the platform."><Link className="btn quiet" to="reports">Open reports</Link></PageHead>
      <Load q={useOrders()}>{(orders) => {
        const sales = weekly(orders, (o) => o.totalPaise)
        const counts = weekly(orders, () => 1)
        const good = orders.filter((o) => o.status !== 'Cancelled')
        const complaints = feedback.data?.filter((f) => f.kind === 'complaint' && f.status !== 'Resolved' && f.status !== 'Rejected') ?? []
        const unverified = farmers.data?.filter((f) => !f.verified) ?? []
        const categoryOf = new Map(products.data?.map((p) => [p.id, p.category]))
        return (
          <>
            <Kpis items={[
              { label: 'Sales in 4 weeks', value: moneyShort(last4(sales)), icon: IndianRupee, change: change(sales), trend: sales.map((x) => x.value) }, { label: 'Orders in 4 weeks', value: String(last4(counts)), icon: ShoppingBag, change: change(counts), trend: counts.map((x) => x.value) },
              { label: 'Verified farms', value: String((farmers.data?.length ?? 0) - unverified.length), icon: Sprout, note: `${unverified.length} waiting for a check` },
              { label: 'Average rating', value: average(reviewsOf(feedback.data ?? []).map((f) => f.rating)).toFixed(1), icon: Star, note: `${reviewsOf(feedback.data ?? []).length} product reviews` },
            ]} />
            <div className="panels wide-first">
              <Panel title="Sales per week"><Columns title="Sales per week" data={sales} format={money} short={moneyShort} /></Panel>
              <Panel title="Sales by category"><Bars format={moneyShort} data={totals(good.flatMap((o) => o.items), (i) => categoryOf.get(i.productId) ?? 'Other', (i) => i.qty * i.pricePaise)} /></Panel>
            </div>
            <div className="panels three">
              <Panel title="Sales by farm"><Bars format={moneyShort} data={totals(good, (o) => o.farmName, (o) => o.totalPaise)} /></Panel>
              <Panel title="Who is buying"><Split title="Sales by buyer" format={moneyShort} parts={[{ label: 'Customers', value: soldTo(good, 'customer') }, { label: 'Businesses', value: soldTo(good, 'business') }]} /><h3>Open orders</h3><Bars data={ORDER_STEPS.slice(0, 4).map((s) => ({ label: s, value: orders.filter((o) => o.status === s).length }))} /></Panel>
              <Panel title="Needs attention"><ul className="lines">
                {unverified.map((f) => <li key={f.id}><div><Link to="farmers"><b>Check {f.farm}</b></Link><span className="muted">Not verified yet</span></div></li>)}
                {complaints.slice(0, 4).map((f) => <li key={f.id}><div><Link to="feedback"><b>{f.category} complaint {f.id}</b></Link><span className="muted">{f.assignee ? `With ${f.assignee}` : 'Not assigned'}</span></div><Badge>{f.status}</Badge></li>)}
              </ul></Panel>
            </div>
          </>
        )
      }}</Load>
    </>
  )
}

export function Farmers() {
  const products = useProducts()
  const [asking, setAsking] = useState<Farmer | null>(null)
  const verify = useAct((f: Farmer) => services.farmers.setVerified(f.id, !f.verified), (f) => `${f.farm} is ${f.verified ? 'no longer verified' : 'verified'}`)
  return (
    <>
      <PageHead title="Farmer verification" text="Buyers see a tick beside verified farms." />
      <Load q={useFarmers()}>{(farmers) => <Panel><DataTable rows={farmers} search={(f) => `${f.name} ${f.farm} ${f.village} ${f.district}`} filters={[{ label: 'Status', options: ['Verified', 'Not verified'], test: (f, v) => (f.verified ? 'Verified' : 'Not verified') === v }]} empty="No farmers match" columns={[
        { head: 'Farm', cell: (f) => <><Link to={`/farm/${f.id}`}><b>{f.farm}</b></Link><small>{f.name}</small></>, sort: (f) => f.farm }, { head: 'Place', cell: (f) => `${f.village}, ${f.district}`, sort: (f) => f.district },
        { head: 'Since', num: true, cell: (f) => f.since, sort: (f) => f.since }, { head: 'Products', num: true, cell: (f) => products.data?.filter((p) => p.farmerId === f.id).length ?? 0 },
        { head: 'Status', cell: (f) => <Badge>{f.verified ? 'Verified' : 'Not verified'}</Badge> }, { head: 'Action', cell: (f) => <Button small kind="quiet" onClick={() => setAsking(f)}>{f.verified ? 'Remove tick' : 'Verify'}</Button> },
      ]} /></Panel>}</Load>
      {asking && <Confirm title={asking.verified ? `Remove the tick from ${asking.farm}?` : `Verify ${asking.farm}?`} text={asking.verified ? 'Buyers will no longer see this farm as verified.' : 'Confirm that you have checked the farmer’s identity and land records.'} action={asking.verified ? 'Remove tick' : 'Verify farm'} busy={verify.isPending} onClose={() => setAsking(null)} onConfirm={() => verify.mutate(asking, { onSettled: () => setAsking(null) })} />}
    </>
  )
}

export function UsersPage() {
  const orders = useOrders()
  const [asking, setAsking] = useState<User | null>(null)
  const toggle = useAct((u: User) => services.admin.setUserActive(u.id, !u.active), (u) => `${u.name} is ${u.active ? 'suspended' : 'active again'}`)
  /** What a buyer spent, or what a farmer sold. */
  const value = (u: User) => orders.data?.filter((o) => (u.farmerId ? o.farmerId === u.farmerId : o.buyerId === u.id) && o.status !== 'Cancelled').reduce((s, o) => s + o.totalPaise, 0) ?? 0
  return (
    <>
      <PageHead title="Users" text="Everyone with an account. Suspending someone stops them logging in." />
      <Load q={useUsers()}>{(users) => <Panel><DataTable rows={users} search={(u) => `${u.name} ${u.email} ${u.city}`} filters={[{ label: 'Role', options: Object.values(roleName), test: (u, v) => roleName[u.role] === v }, { label: 'Status', options: ['Active', 'Suspended'], test: (u, v) => u.active === (v === 'Active') }]} empty="No users match" columns={[
        { head: 'User', cell: (u) => <><b>{u.name}</b><small>{u.email}</small></>, sort: (u) => u.name }, { head: 'Role', cell: (u) => roleName[u.role], sort: (u) => u.role }, { head: 'City', cell: (u) => u.city, sort: (u) => u.city },
        { head: 'Joined', cell: (u) => date(u.joined), sort: (u) => u.joined }, { head: 'Traded', num: true, cell: (u) => (u.role === 'admin' ? 'None' : money(value(u))), sort: value }, { head: 'Status', cell: (u) => <Badge>{u.active ? 'Active' : 'Suspended'}</Badge> },
        { head: 'Action', cell: (u) => (u.role === 'admin' ? null : <Button small kind="quiet" onClick={() => setAsking(u)}>{u.active ? 'Suspend' : 'Restore'}</Button>) },
      ]} /></Panel>}</Load>
      {asking && <Confirm title={`${asking.active ? 'Suspend' : 'Restore'} ${asking.name}?`} text={asking.active ? 'They will not be able to log in until an admin restores the account.' : 'They will be able to log in again.'} action={asking.active ? 'Suspend account' : 'Restore account'} busy={toggle.isPending} onClose={() => setAsking(null)} onConfirm={() => toggle.mutate(asking, { onSettled: () => setAsking(null) })} />}
    </>
  )
}

export function Products() {
  const toggle = useAct((p: ProductView) => services.products.setActive(p.id, !p.active), (p) => `${p.name} is ${p.active ? 'off sale' : 'on sale'}`)
  return (
    <>
      <PageHead title="Products" text="Take a product off sale if there is a problem with it." />
      <Load q={useProducts()}>{(products) => <Panel><DataTable rows={products} search={(p) => `${p.name} ${p.farmer.farm}`} filters={[{ label: 'Category', options: CATEGORIES, test: (p, v) => p.category === v }, { label: 'Status', options: ['On sale', 'Paused'], test: (p, v) => p.active === (v === 'On sale') }]} empty="No products match" columns={[
        { head: 'Product', cell: (p) => <span className="cell-pic"><Thumb art={p.art} /><span><Link to={`/product/${p.id}`}><b>{p.name}</b></Link><small>{p.farmer.farm}</small></span></span>, sort: (p) => p.name }, { head: 'Category', cell: (p) => p.category, sort: (p) => p.category },
        { head: 'Price', num: true, cell: (p) => money(p.pricePaise), sort: (p) => p.pricePaise }, { head: 'Stock', num: true, cell: (p) => p.stock, sort: (p) => p.stock }, { head: 'Rating', cell: (p) => <Stars value={p.rating} count={p.ratingCount} />, sort: (p) => p.rating },
        { head: 'Status', cell: (p) => <Badge>{p.active ? 'On sale' : 'Paused'}</Badge> }, { head: 'Action', cell: (p) => <Button small kind="quiet" onClick={() => toggle.mutate(p)}>{p.active ? 'Take off sale' : 'Put on sale'}</Button> },
      ]} /></Panel>}</Load>
    </>
  )
}

export function Payments() {
  return (
    <>
      <PageHead title="Payments" text="Every payment here is simulated. No money has moved." />
      <Load q={usePayments()}>{(rows) => {
        const paid = rows.filter((p) => p.status === 'Simulated paid').reduce((s, p) => s + p.amountPaise, 0)
        const due = rows.filter((p) => p.status === 'Due on delivery').reduce((s, p) => s + p.amountPaise, 0)
        const back = rows.filter((p) => p.status === 'Simulated refund').reduce((s, p) => s + p.amountPaise, 0)
        return (
          <>
            <Kpis items={[{ label: 'Simulated paid', value: moneyShort(paid), icon: IndianRupee, note: 'All time' }, { label: 'Due on delivery', value: moneyShort(due), icon: IndianRupee, note: 'Cash orders' }, { label: 'Simulated refunds', value: moneyShort(back), icon: IndianRupee, note: 'Cancelled orders' }, { label: 'Fee rate', value: `${PLATFORM_FEE * 100}%`, icon: IndianRupee, note: 'Of produce sold' }]} />
            <Panel><DataTable rows={rows} search={(p) => `${p.id} ${p.orderId} ${p.payer} ${p.farmName}`} filters={[{ label: 'Status', options: ['Simulated paid', 'Due on delivery', 'Simulated refund'], test: (p, v) => p.status === v }, { label: 'Method', options: ['UPI', 'Card', 'Cash on delivery'], test: (p, v) => p.method === v }]} empty="No payments match" columns={[
              { head: 'Payment', cell: (p) => <><b>{p.id}</b><small><Link to={`/admin/orders/${p.orderId}`}>{p.orderId}</Link></small></>, sort: (p) => p.id }, { head: 'Date', cell: (p) => date(p.at), sort: (p) => p.at }, { head: 'From', cell: (p) => p.payer, sort: (p) => p.payer }, { head: 'For', cell: (p) => p.farmName, sort: (p) => p.farmName },
              { head: 'Method', cell: (p) => p.method }, { head: 'Amount', num: true, cell: (p) => money(p.amountPaise), sort: (p) => p.amountPaise }, { head: 'Status', cell: (p) => <Badge>{p.status}</Badge> },
            ]} /></Panel>
          </>
        )
      }}</Load>
    </>
  )
}

export function Deliveries() {
  return (
    <>
      <PageHead title="Deliveries" text="Where each order is between the farm and the buyer." />
      <Load q={useDeliveries()}>{(rows) => <Panel><DataTable rows={rows} search={(d) => `${d.id} ${d.orderId} ${d.city} ${d.farmName}`} filters={[{ label: 'Status', options: ORDER_STEPS, test: (d, v) => d.status === v }, { label: 'Partner', options: ['Kongu Cold Chain', 'Delta Express'], test: (d, v) => d.partner === v }]} empty="No deliveries match" columns={[
        { head: 'Delivery', cell: (d) => <><b>{d.id}</b><small><Link to={`/admin/orders/${d.orderId}`}>{d.orderId}</Link></small></>, sort: (d) => d.id }, { head: 'From', cell: (d) => d.farmName, sort: (d) => d.farmName }, { head: 'To', cell: (d) => d.city, sort: (d) => d.city },
        { head: 'Partner', cell: (d) => d.partner, sort: (d) => d.partner }, { head: 'Charge', num: true, cell: (d) => (d.chargePaise ? money(d.chargePaise) : 'Free'), sort: (d) => d.chargePaise }, { head: 'Due', cell: (d) => date(d.due), sort: (d) => d.due }, { head: 'Status', cell: (d) => <Badge>{d.status}</Badge> },
      ]} /></Panel>}</Load>
    </>
  )
}

type RateForm = Record<'charge' | 'freeAbove' | 'days', string>
const buyerTypes = [['customer', 'Customers'], ['business', 'Business buyers']] as const
const toForm = (r: DeliveryRate): RateForm => ({ charge: String(r.chargePaise / 100), freeAbove: r.freeAbovePaise === null ? '' : String(r.freeAbovePaise / 100), days: String(r.days) })

export function DeliveryCharges() {
  return (
    <>
      <PageHead title="Delivery charges and days" text="Charged once for each farm in an order. Buyers see the charge and the delivery day before they order. Changes apply to new orders only." />
      <Load q={useDeliveryRates()}>{(rates) => <Load q={useOrders()}>{(orders) => {
        const good = orders.filter((o) => o.status !== 'Cancelled')
        const charged = good.filter((o) => o.deliveryPaise > 0)
        const points = weekly(orders, (o) => o.deliveryPaise)
        return (
          <>
            <RateEditor key={JSON.stringify(rates)} rates={rates} />
            <Kpis items={[
              { label: 'Charged in 4 weeks', value: money(last4(points)), icon: Truck, change: change(points), trend: points.map((p) => p.value) }, { label: 'All delivery charges', value: money(add(good, (o) => o.deliveryPaise)), icon: IndianRupee, note: 'Cancelled orders left out' },
              { label: 'Orders charged', value: String(charged.length), icon: ShoppingBag, note: `of ${plural(good.length, 'order')}` }, { label: 'Free deliveries', value: String(good.length - charged.length), icon: Gift, note: 'Reached the free amount' },
            ]} />
            <Panel title="Charges per week"><Columns title="Delivery charges per week" data={points} format={money} short={moneyShort} /></Panel>
          </>
        )
      }}</Load>}</Load>
    </>
  )
}

function RateEditor({ rates }: { rates: DeliveryRates }) {
  const [form, setForm] = useState({ customer: toForm(rates.customer), business: toForm(rates.business) })
  const [errors, setErrors] = useState<Record<string, Errors>>({})
  const save = useAct((r: DeliveryRates) => services.deliveries.setRates(r), 'Delivery settings saved')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const bad: Record<string, Errors> = {}
    const next = structuredClone(rates)
    for (const [key] of buyerTypes) {
      const r = check(rateSchema, form[key])
      if (r.ok) next[key] = { chargePaise: toPaise(r.data.charge), freeAbovePaise: r.data.freeAbove ? toPaise(r.data.freeAbove) : null, days: r.data.days }
      else bad[key] = r.errors
    }
    setErrors(bad)
    if (!Object.keys(bad).length) save.mutate(next)
  }
  return (
    <form onSubmit={submit} noValidate>
      <div className="panels">
        {buyerTypes.map(([key, title]) => {
          const set = (field: keyof RateForm, v: string) => setForm({ ...form, [key]: { ...form[key], [field]: v } })
          const { chargePaise, freeAbovePaise, days } = rates[key]
          return (
            <Panel key={key} title={title}>
              <p className="charge"><Truck size={18} aria-hidden />Now: {chargePaise ? money(chargePaise) : 'free'}{chargePaise > 0 && (freeAbovePaise === null ? ', never free' : `, free from ${money(freeAbovePaise)}`)}. Arrives {inDays(days)}.</p>
              <div className="two">
                <Field label="Charge in ₹" error={errors[key]?.charge}><input inputMode="decimal" value={form[key].charge} onChange={(e) => set('charge', e.target.value)} /></Field>
                <Field label="Free from, in ₹" error={errors[key]?.freeAbove} hint="Leave empty to always charge."><input inputMode="decimal" value={form[key].freeAbove} onChange={(e) => set('freeAbove', e.target.value)} /></Field>
                <Field label="Delivery takes, in days" error={errors[key]?.days} hint="The earliest day buyers can choose."><input inputMode="numeric" value={form[key].days} onChange={(e) => set('days', e.target.value)} /></Field>
              </div>
            </Panel>
          )
        })}
      </div>
      <div className="row end form-end"><Button type="submit" busy={save.isPending}>Save delivery settings</Button></div>
    </form>
  )
}

export function Commissions() {
  return (
    <>
      <PageHead title="Commissions" text={`FarmDirect keeps ${PLATFORM_FEE * 100}% of delivered produce. Weekly totals are worked out from orders, and payouts are simulated.`} />
      <Load q={useOrders()}>{(orders) => <PayoutData>{(rows) => {
        const sum = (key: 'feePaise' | 'netPaise', xs = rows) => xs.reduce((s, p) => s + p[key], 0)
        const fees = weekly(orders.filter((o) => o.status === 'Delivered'), (o) => o.subtotalPaise - farmerShare(o.subtotalPaise))
        const upcoming = rows.filter((p) => p.status === 'Upcoming')
        return (
          <>
            <Kpis items={[
              { label: 'Commission in 4 weeks', value: moneyShort(last4(fees)), icon: BadgePercent, change: change(fees), trend: fees.map((f) => f.value) }, { label: 'All commission', value: moneyShort(sum('feePaise')), icon: IndianRupee, note: 'On delivered orders' },
              { label: 'Owed to farmers', value: moneyShort(sum('netPaise', upcoming)), icon: Sprout, note: plural(upcoming.length, 'payout') + ' upcoming' }, { label: 'Paid to farmers', value: moneyShort(sum('netPaise') - sum('netPaise', upcoming)), icon: Wallet, note: 'Simulated' },
            ]} />
            <div className="panels wide-first">
              <Panel title="Commission per week"><Columns title="Commission per week" data={fees} format={money} short={moneyShort} /></Panel>
              <Panel title="Commission by farm"><Bars format={moneyShort} data={totals(rows, (p) => p.farmName, (p) => p.feePaise)} /></Panel>
            </div>
            <Panel title="Farmer payouts" aside={<Button small kind="quiet" icon={Download} onClick={() => downloadCsv('commissions', PAYOUT_HEAD, rows.map(payoutRow))}>Export CSV</Button>}><DataTable rows={rows} search={(p) => `${p.id} ${p.farmName}`} filters={[{ label: 'Status', options: ['Simulated paid', 'Upcoming'], test: (p, v) => p.status === v }]} empty="No payouts match" columns={[
              { head: 'Week from', cell: (p) => date(p.weekStart), sort: (p) => p.weekStart }, { head: 'Farm', cell: (p) => <b>{p.farmName}</b>, sort: (p) => p.farmName }, { head: 'Orders', num: true, cell: (p) => p.orders, sort: (p) => p.orders }, { head: 'Sold', num: true, cell: (p) => money(p.soldPaise), sort: (p) => p.soldPaise },
              { head: 'Commission', num: true, cell: (p) => <b>{money(p.feePaise)}</b>, sort: (p) => p.feePaise }, { head: 'Farmer earns', num: true, cell: (p) => money(p.netPaise), sort: (p) => p.netPaise }, { head: 'Status', cell: (p) => <Badge>{p.status}</Badge> },
            ]} /></Panel>
          </>
        )
      }}</PayoutData>}</Load>
    </>
  )
}
const PayoutData = ({ children }: { children: (rows: Payout[]) => ReactNode }) => <Load q={usePayouts()}>{children}</Load>

type Row = { id: string; cells: (string | number)[] }
const ranges: Record<string, number> = { 'Last 7 days': 7, 'Last 30 days': 30, 'Last 60 days': 60 }
/** Each report turns the chosen orders into rows. Money stays in paise until it is shown or exported. */
const reports: Record<string, { about: string; head: string[]; money: number[]; build: (orders: Order[]) => Row[] }> = {
  'Sales by farm': { about: 'What each farm sold, with commission and delivery charges.', head: ['Farm', 'Orders', 'Delivery charges', 'Commission', 'Produce sold'], money: [2, 3, 4], build: (os) => group(os, (o) => o.farmName, (g) => { const sold = add(g, (o) => o.subtotalPaise); return [g.length, add(g, (o) => o.deliveryPaise), sold - add(g, (o) => farmerShare(o.subtotalPaise)), sold] }) },
  'Sales by product': { about: 'Quantity and value of every product sold.', head: ['Product', 'Orders', 'Quantity', 'Produce sold'], money: [3], build: (os) => group(os.flatMap((o) => o.items), (i) => i.name, (g) => [g.length, add(g, (i) => i.qty), add(g, (i) => i.qty * i.pricePaise)]) },
  'Sales by city': { about: 'Where orders are delivered.', head: ['City', 'Orders', 'Order value'], money: [2], build: (os) => group(os, (o) => o.city, (g) => [g.length, add(g, (o) => o.totalPaise)]) },
  'All orders': { about: 'One line for each order.', head: ['Order', 'Date', 'Buyer', 'Farm', 'Status', 'Total'], money: [5], build: (os) => os.map((o) => ({ id: o.id, cells: [o.id, date(o.createdAt), o.buyerName, o.farmName, o.status, o.totalPaise] })) },
}
const add = <T,>(rows: T[], value: (r: T) => number) => rows.reduce((s, r) => s + value(r), 0)
function group<T>(rows: T[], key: (r: T) => string, cells: (g: T[]) => number[]): Row[] {
  const map = new Map<string, T[]>()
  for (const r of rows) map.set(key(r), [...(map.get(key(r)) ?? []), r])
  return [...map].map(([k, g]) => ({ id: k, cells: [k, ...cells(g)] })).sort((a, b) => Number(b.cells.at(-1)) - Number(a.cells.at(-1)))
}

export function Reports() {
  const [name, setName] = useState('Sales by farm')
  const [range, setRange] = useState('Last 30 days')
  const report = reports[name]
  return (
    <>
      <PageHead title="Reports" text="Built from the orders on the platform. Cancelled orders count only in the full order list." />
      <Load q={useOrders()}>{(orders) => {
        const inRange = orders.filter((o) => Date.now() - +new Date(o.createdAt) < ranges[range] * DAY && (name === 'All orders' || o.status !== 'Cancelled'))
        const rows = report.build(inRange)
        return (
          <>
            <ul className="report-list" role="radiogroup" aria-label="Report">{Object.entries(reports).map(([k, r]) => <li key={k}><label className={k === name ? 'on' : ''}><input type="radio" name="report" checked={k === name} onChange={() => setName(k)} /><b>{k}</b><span>{r.about}</span></label></li>)}</ul>
            <Panel title={name} aside={<span className="row"><select aria-label="Period" value={range} onChange={(e) => setRange(e.target.value)}>{Object.keys(ranges).map((r) => <option key={r}>{r}</option>)}</select><Button small icon={Download} disabled={!rows.length} onClick={() => downloadCsv(name.toLowerCase().replaceAll(' ', '-'), report.head.map((h, i) => (report.money.includes(i) ? `${h} (INR)` : h)), rows.map((r) => r.cells.map((c, i) => (report.money.includes(i) ? Number(c) / 100 : c))))}>Export CSV</Button></span>}>
              <DataTable key={name} rows={rows} empty="No orders in this period" search={(r) => r.cells.join(' ')} columns={report.head.map((head, i) => ({ head, num: typeof rows[0]?.cells[i] === 'number', cell: (r: Row) => (report.money.includes(i) ? money(Number(r.cells[i])) : i ? r.cells[i] : <b>{r.cells[i]}</b>), sort: (r: Row) => r.cells[i] }))} />
            </Panel>
          </>
        )
      }}</Load>
    </>
  )
}
