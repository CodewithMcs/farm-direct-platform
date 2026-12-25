import { Trash2, Truck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SlotPicker, slotText } from '../../components/SlotPicker'
import { Button, Empty, Field, Load, PageHead, Panel, Quantity, Thumb } from '../../components/ui'
import { useAct, useAgreements, useAuth, useCart, useDeliveryRates, useProducts } from '../../hooks'
import { dayFromNow, inDays, money, plural } from '../../lib/format'
import { deliveryFee, rateFor, unitPrice } from '../../lib/pricing'
import { homeFor, ordersPath } from '../../lib/roles'
import { check, checkoutSchema, type Errors } from '../../schemas'
import { services } from '../../services'
import { WINDOWS, type DeliveryRates, type PayMethod, type PlaceOrderInput, type ProductView, type Slot } from '../../types'

const methods: [PayMethod, string][] = [['UPI', 'Simulated. No UPI request is sent.'], ['Card', 'Simulated. You will not be asked for a card number.'], ['Cash on delivery', 'Marked as due on delivery.']]

export function CartPage() {
  const cart = useCart()
  const products = useProducts()
  const rates = useDeliveryRates()
  return (
    <div className="wrap page">
      <PageHead title="Your cart" text="Each farm packs and sends its own part of your order." />
      {cart.count === 0 ? <Empty title="Your cart is empty" text="Add something from the farms and it will wait for you here."><Link className="btn primary" to="/shop">Browse produce</Link></Empty>
        : <Load q={products}>{(all) => <Load q={rates}>{(r) => <Checkout products={all} rates={r} />}</Load>}</Load>}
    </div>
  )
}

function Checkout({ products, rates }: { products: ProductView[]; rates: DeliveryRates }) {
  const { user } = useAuth()
  const cart = useCart()
  const go = useNavigate()
  const agreements = useAgreements().data
  const rate = rateFor(rates, user?.role)
  const [form, setForm] = useState({ address: user?.address ?? '', city: user?.city ?? '' })
  const [slot, setSlot] = useState<Slot>(() => ({ date: dayFromNow(rate.days), window: WINDOWS[0] }))
  const [method, setMethod] = useState<PayMethod>('UPI')
  const [errors, setErrors] = useState<Errors>({})
  const lines = cart.lines.flatMap((l) => { const p = products.find((x) => x.id === l.productId); return p ? [{ p, qty: l.qty, price: unitPrice(p, l.qty, user?.role, agreements) }] : [] })
  const farms = [...new Set(lines.map((l) => l.p.farmerId))].map((id) => {
    const own = lines.filter((l) => l.p.farmerId === id)
    const subtotal = own.reduce((s, l) => s + l.price * l.qty, 0)
    return { id, farmer: own[0].p.farmer, own, subtotal, delivery: deliveryFee(subtotal, rate) }
  })
  const subtotal = farms.reduce((s, f) => s + f.subtotal, 0)
  const delivery = farms.reduce((s, f) => s + f.delivery, 0)
  const buyer = user?.role === 'customer' || user?.role === 'business'
  const place = useAct((input: PlaceOrderInput) => services.orders.place(input).then((made) => {
    cart.clear()
    go(made.length === 1 ? `${ordersPath(user!.role)}/${made[0].id}` : ordersPath(user!.role))
  }), 'Demo order placed. No money was taken.')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = check(checkoutSchema, form)
    if (!r.ok) return setErrors(r.errors)
    setErrors({})
    place.mutate({ ...r.data, method, slot, expectedPaise: subtotal + delivery, lines: lines.map((l) => ({ productId: l.p.id, qty: l.qty })) })
  }
  if (!lines.length) return <Empty title="These items are no longer on sale" text="The farms have taken them down."><Button onClick={cart.clear}>Empty the cart</Button></Empty>
  return (
    <div className="checkout">
      <div>
        {farms.map((f) => (
          <Panel key={f.id} title={f.farmer.farm} aside={<span className="charge"><Truck size={17} aria-hidden />{f.delivery ? <>Delivery {money(f.delivery)}</> : 'Free delivery'}</span>}>
            {f.delivery > 0 && rate.freeAbovePaise !== null && <div className="free-bar"><i><em style={{ width: `${(f.subtotal / rate.freeAbovePaise) * 100}%` }} /></i><p>Add {money(rate.freeAbovePaise - f.subtotal)} more from this farm for free delivery</p></div>}
            <ul className="lines">{f.own.map(({ p, qty, price }) => (
              <li key={p.id}>
                <Thumb art={p.art} />
                <div><Link to={`/product/${p.id}`}><b>{p.name}</b></Link><span className="muted">{money(price)} / {p.unit}</span>{qty > p.stock && <span className="warn-text">{p.stock ? `Only ${p.stock} left` : 'Sold out. Remove it to continue.'}</span>}</div>
                <Quantity value={qty} max={Math.max(p.stock, 1)} onChange={(n) => cart.set(p.id, n)} label={`Quantity of ${p.name}`} />
                <b className="sum">{money(price * qty)}</b>
                <button type="button" className="icon" aria-label={`Remove ${p.name}`} onClick={() => cart.remove(p.id)}><Trash2 size={18} /></button>
              </li>
            ))}</ul>
          </Panel>
        ))}
      </div>
      <Panel title="Checkout" className="sticky">
        <dl className="sums">
          <div><dt>Produce</dt><dd>{money(subtotal)}</dd></div>{farms.length > 1 ? farms.map((f) => <div key={f.id}><dt>Delivery, {f.farmer.farm}</dt><dd>{f.delivery ? money(f.delivery) : 'Free'}</dd></div>) : <div><dt>Delivery</dt><dd>{delivery ? money(delivery) : 'Free'}</dd></div>}
          <div className="total"><dt>Total</dt><dd>{money(subtotal + delivery)}</dd></div>
        </dl>
        <div className="delivery"><Truck size={22} aria-hidden /><p><b>Arrives {slotText(slot)}</b><span>The earliest day is {inDays(rate.days)}.{buyer && ' Change it below.'}</span></p></div>
        {farms.length > 1 && <p className="muted">This becomes {plural(farms.length, 'order')}, one for each farm.</p>}
        {!user ? <Link className="btn primary full" to="/login" state={{ from: '/cart' }}>Log in to check out</Link>
          : !buyer ? <p className="muted">Your account cannot place orders. Log in as a customer or business buyer, or <Link to={homeFor[user.role]}>go to your dashboard</Link>.</p>
            : <form onSubmit={submit} noValidate>
              <Field label="House number and street" error={errors.address}><input id="address" autoComplete="street-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
              <Field label="City or town" error={errors.city}><input id="city" autoComplete="address-level2" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
              <SlotPicker value={slot} onChange={setSlot} from={rate.days} count={user.role === 'business' ? 21 : 5} />
              <fieldset className="methods"><legend>Payment (simulated)</legend>{methods.map(([m, note]) => <label key={m}><input type="radio" name="method" checked={method === m} onChange={() => setMethod(m)} /><span><b>{m}</b><small>{note}</small></span></label>)}</fieldset>
              <Button type="submit" className="full" busy={place.isPending}>Place demo order</Button>
            </form>}
      </Panel>
    </div>
  )
}
