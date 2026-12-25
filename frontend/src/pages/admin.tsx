import { IndianRupee, ShoppingBag, Sprout, Star } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bars, Columns } from '../components/charts'
import { Badge, Button, Confirm, DataTable, Kpis, Load, PageHead, Panel, Stars, Thumb } from '../components/ui'
import { useAct, useDeliveries, useFarmers, useFeedback, useOrders, usePayments, useProducts, useUsers } from '../hooks'
import { date, money, moneyShort } from '../lib/format'
import { PLATFORM_FEE } from '../lib/pricing'
import { average, change, last4, reviewsOf, totals, weekly } from '../lib/stats'
import { services } from '../services'
import { CATEGORIES, ORDER_STEPS, type Farmer, type ProductView, type User } from '../types'

export function Overview() {
  const farmers = useFarmers()
  const feedback = useFeedback()
  const products = useProducts()
  return (
    <>
      <PageHead title="Marketplace overview" text="Sales, orders and anything that needs you." />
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
              { label: 'Sales in 4 weeks', value: moneyShort(last4(sales)), icon: IndianRupee, change: change(sales) }, { label: 'Orders in 4 weeks', value: String(last4(counts)), icon: ShoppingBag, change: change(counts) },
              { label: 'Verified farms', value: String((farmers.data?.length ?? 0) - unverified.length), icon: Sprout, note: `${unverified.length} waiting for a check` },
              { label: 'Average rating', value: average(reviewsOf(feedback.data ?? []).map((f) => f.rating)).toFixed(1), icon: Star, note: `${reviewsOf(feedback.data ?? []).length} product reviews` },
            ]} />
            <div className="panels wide-first">
              <Panel title="Sales per week"><Columns title="Sales per week" data={sales} format={money} /></Panel>
              <Panel title="Sales by category"><Bars format={moneyShort} data={totals(good.flatMap((o) => o.items), (i) => categoryOf.get(i.productId) ?? 'Other', (i) => i.qty * i.pricePaise)} /></Panel>
            </div>
            <div className="panels three">
              <Panel title="Sales by farm"><Bars format={moneyShort} data={totals(good, (o) => o.farmName, (o) => o.totalPaise)} /></Panel>
              <Panel title="Open orders"><Bars data={ORDER_STEPS.slice(0, 4).map((s) => ({ label: s, value: orders.filter((o) => o.status === s).length }))} /></Panel>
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
      <PageHead title="Farmers" text="Buyers see a tick beside verified farms." />
      <Load q={useFarmers()}>{(farmers) => <Panel><DataTable rows={farmers} search={(f) => `${f.name} ${f.farm} ${f.village} ${f.district}`} filters={[{ label: 'Status', options: ['Verified', 'Not verified'], test: (f, v) => (f.verified ? 'Verified' : 'Not verified') === v }]} empty="No farmers match" columns={[
        { head: 'Farm', cell: (f) => <><Link to={`/farm/${f.id}`}><b>{f.farm}</b></Link><small>{f.name}</small></>, sort: (f) => f.farm }, { head: 'Place', cell: (f) => `${f.village}, ${f.district}`, sort: (f) => f.district },
        { head: 'Since', num: true, cell: (f) => f.since, sort: (f) => f.since }, { head: 'Products', num: true, cell: (f) => products.data?.filter((p) => p.farmerId === f.id).length ?? 0 },
        { head: 'Status', cell: (f) => <Badge>{f.verified ? 'Verified' : 'Not verified'}</Badge> }, { head: 'Action', cell: (f) => <Button small kind="quiet" onClick={() => setAsking(f)}>{f.verified ? 'Remove tick' : 'Verify'}</Button> },
      ]} /></Panel>}</Load>
      {asking && <Confirm title={asking.verified ? `Remove the tick from ${asking.farm}?` : `Verify ${asking.farm}?`} text={asking.verified ? 'Buyers will no longer see this farm as verified.' : 'Confirm that you have checked the farmer’s identity and land records.'} action={asking.verified ? 'Remove tick' : 'Verify farm'} busy={verify.isPending} onClose={() => setAsking(null)} onConfirm={() => verify.mutate(asking, { onSettled: () => setAsking(null) })} />}
    </>
  )
}

export function Buyers() {
  const orders = useOrders()
  const [asking, setAsking] = useState<User | null>(null)
  const toggle = useAct((u: User) => services.admin.setUserActive(u.id, !u.active), (u) => `${u.name} is ${u.active ? 'suspended' : 'active again'}`)
  const spent = (u: User) => orders.data?.filter((o) => o.buyerId === u.id && o.status !== 'Cancelled').reduce((s, o) => s + o.totalPaise, 0) ?? 0
  return (
    <>
      <PageHead title="Buyers" text="Customers and businesses with an account." />
      <Load q={useUsers()}>{(users) => <Panel><DataTable rows={users.filter((u) => u.role === 'customer' || u.role === 'business')} search={(u) => `${u.name} ${u.email} ${u.city}`} filters={[{ label: 'Type', options: ['Customer', 'Business'], test: (u, v) => u.role === v.toLowerCase() }]} empty="No buyers match" columns={[
        { head: 'Buyer', cell: (u) => <><b>{u.name}</b><small>{u.email}</small></>, sort: (u) => u.name }, { head: 'Type', cell: (u) => (u.role === 'business' ? 'Business' : 'Customer'), sort: (u) => u.role }, { head: 'City', cell: (u) => u.city, sort: (u) => u.city },
        { head: 'Joined', cell: (u) => date(u.joined), sort: (u) => u.joined }, { head: 'Spent', num: true, cell: (u) => money(spent(u)), sort: spent }, { head: 'Status', cell: (u) => <Badge>{u.active ? 'Active' : 'Suspended'}</Badge> },
        { head: 'Action', cell: (u) => <Button small kind="quiet" onClick={() => setAsking(u)}>{u.active ? 'Suspend' : 'Restore'}</Button> },
      ]} /></Panel>}</Load>
      {asking && <Confirm title={`${asking.active ? 'Suspend' : 'Restore'} ${asking.name}?`} text={asking.active ? 'They will not be able to log in until an admin restores the account.' : 'They will be able to log in and order again.'} action={asking.active ? 'Suspend account' : 'Restore account'} busy={toggle.isPending} onClose={() => setAsking(null)} onConfirm={() => toggle.mutate(asking, { onSettled: () => setAsking(null) })} />}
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
        { head: 'Partner', cell: (d) => d.partner, sort: (d) => d.partner }, { head: 'Due', cell: (d) => date(d.due), sort: (d) => d.due }, { head: 'Status', cell: (d) => <Badge>{d.status}</Badge> },
      ]} /></Panel>}</Load>
    </>
  )
}
