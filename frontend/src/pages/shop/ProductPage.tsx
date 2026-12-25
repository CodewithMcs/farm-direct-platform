import { BadgeCheck, CalendarDays, Leaf, Package, ShoppingBasket, Truck, Wheat } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Photo } from '../../components/Photo'
import { per, ProductCard, SaveButton, Verified } from '../../components/ProductCard'
import { Badge, Button, Load, Quantity, Stars } from '../../components/ui'
import { useAgreements, useAuth, useCart, useDeliveryTerms, useHarvests, useProduct, useProductReviews, useProducts, useToast } from '../../hooks'
import { ago, amount, date, inDays, money, shortDay } from '../../lib/format'
import { unitPrice } from '../../lib/pricing'
import type { ProductView } from '../../types'
import { RatingSummary, ReviewCard } from '../feedback/shared'

export function ProductPage() {
  const { id = '' } = useParams()
  return <div className="wrap page"><Load q={useProduct(id)}>{(p) => <Detail key={p.id} p={p} />}</Load></div>
}

function Detail({ p }: { p: ProductView }) {
  const { user } = useAuth()
  const cart = useCart()
  const toast = useToast()
  const [qty, setQty] = useState(1)
  const reviews = useProductReviews(p.id)
  const all = useProducts()
  const next = useHarvests().data?.find((h) => h.productId === p.id)
  const rate = useDeliveryTerms()
  const price = unitPrice(p, qty, user?.role, useAgreements().data)
  const related = all.data?.filter((x) => x.id !== p.id && x.category === p.category).slice(0, 4) ?? []
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/shop">Shop</Link> / <Link to={`/shop?category=${encodeURIComponent(p.category)}`}>{p.category}</Link> / {p.name}</nav>
      <section className="detail">
        <div className="pic"><Photo art={p.art} w={640} h={600} alt={p.name} eager />{p.organic && <span className="tag">Organic</span>}<SaveButton p={p} /></div>
        <div>
          <h1>{p.name}</h1>
          <p className="row"><Stars value={p.rating} count={p.ratingCount} />{p.stock === 0 ? <Badge>Sold out</Badge> : p.stock <= p.lowAt ? <Badge>Low stock</Badge> : <Badge>In stock</Badge>}</p>
          <p className="price"><b>{money(price)}</b> <span>{per(p.unit)}</span>{price < p.pricePaise && <s>{money(p.pricePaise)}</s>}</p>
          <p>{p.about}</p>
          {p.stock > 0 ? <div className="row buy-row">
            <Quantity value={qty} onChange={setQty} max={p.stock} label={`Quantity of ${p.name}`} />
            <Button icon={ShoppingBasket} className="big" onClick={() => { cart.add(p.id, qty, p.stock); toast(`${p.name} added to your cart`) }}>Add for {money(price * qty)}</Button>
          </div> : <p className="notice">{next ? `Sold out. The next harvest is planned for ${date(next.date)}.` : 'Sold out. The farm has not planned the next harvest yet.'}</p>}
          <dl className="facts">
            <div><dt><CalendarDays size={16} aria-hidden />Harvested</dt><dd>{ago(p.harvested)}</dd></div>
            <div><dt><Leaf size={16} aria-hidden />Grown</dt><dd>{p.organic ? 'Organically' : 'Conventionally'}</dd></div>
            <div><dt><Package size={16} aria-hidden />Available</dt><dd>{p.stock ? amount(p.stock, p.unit) : 'None now'}</dd></div>
            <div><dt><Wheat size={16} aria-hidden />Next harvest</dt><dd>{next ? date(next.date) : 'Not planned'}</dd></div>
          </dl>
          {rate && <div className="delivery"><Truck size={22} aria-hidden /><p>{p.stock > 0 && <b>Get it by {shortDay(rate.arrives)}, {inDays(rate.days)}</b>}<span>{rate.chargePaise === 0 ? 'Free delivery' : <>Delivery {money(rate.chargePaise)} for each farm{rate.freeAbovePaise !== null && `, free from ${money(rate.freeAbovePaise)}`}</>}</span></p></div>}
          {user?.role === 'business' && <p className="notice">Bulk price {money(p.bulkPricePaise)} {per(p.unit)} from {p.bulkMin}. <Link to="/business/source">Ask for a better rate</Link></p>}
          <Link to={`/farm/${p.farmerId}`} className="grower"><i>{p.farmer.name[0]}</i><span><b>{p.farmer.name}</b><Verified farm={p.farmer} /></span><span className="muted">{p.farmer.village}, {p.farmer.district}</span>{p.farmer.verified && <BadgeCheck size={22} aria-hidden />}</Link>
        </div>
      </section>
      <section className="block">
        <h2>What buyers say</h2>
        <Load q={reviews} rows={2}>{(list) => list.length ? <div className="review-split"><RatingSummary items={list} /><div>{list.slice(0, 6).map((f) => <ReviewCard key={f.id} f={f} hideProduct />)}</div></div> : <p className="muted">No reviews yet. Buyers can review this after it is delivered.</p>}</Load>
      </section>
      {related.length > 0 && <section className="block"><h2>More {p.category.toLowerCase()}</h2><div className="products">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></section>}
    </>
  )
}
