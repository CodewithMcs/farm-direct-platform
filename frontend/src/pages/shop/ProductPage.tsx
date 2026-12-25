import { ShoppingBasket } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { artTint, ProduceArt } from '../../components/ProduceArt'
import { ProductCard, Verified } from '../../components/ProductCard'
import { Badge, Button, Load, Quantity, Stars } from '../../components/ui'
import { useAgreements, useAuth, useCart, useProduct, useProductReviews, useProducts, useToast } from '../../hooks'
import { ago, amount, money } from '../../lib/format'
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
  const price = unitPrice(p, qty, user?.role, useAgreements().data)
  const related = all.data?.filter((x) => x.id !== p.id && x.category === p.category).slice(0, 4) ?? []
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/shop">Shop</Link> / <Link to={`/shop?category=${encodeURIComponent(p.category)}`}>{p.category}</Link></nav>
      <section className="detail">
        <div className="pic" style={{ background: artTint(p.art) }}><ProduceArt name={p.art} title={`Illustration of ${p.name}`} /></div>
        <div>
          <h1>{p.name}</h1>
          <Stars value={p.rating} count={p.ratingCount} />
          <p className="price"><b>{money(price)}</b> <span>{/^\d/.test(p.unit) ? 'for' : 'per'} {p.unit}</span>{price < p.pricePaise && <s>{money(p.pricePaise)}</s>}</p>
          <p>{p.about}</p>
          <dl className="facts">
            <div><dt>Harvested</dt><dd>{ago(p.harvested)}</dd></div>
            <div><dt>Grown</dt><dd>{p.organic ? 'Organically' : 'Conventionally'}</dd></div>
            <div><dt>In stock</dt><dd>{p.stock ? amount(p.stock, p.unit) : <Badge>Sold out</Badge>}</dd></div>
            <div><dt>Bulk price</dt><dd>{money(p.bulkPricePaise)} from {p.bulkMin} for businesses</dd></div>
          </dl>
          {p.stock > 0 && <div className="row buy-row">
            <Quantity value={qty} onChange={setQty} max={p.stock} label={`Quantity of ${p.name}`} />
            <Button icon={ShoppingBasket} onClick={() => { cart.add(p.id, qty, p.stock); toast(`${p.name} added to your cart`) }}>Add for {money(price * qty)}</Button>
          </div>}
          <Link to={`/farm/${p.farmerId}`} className="grower"><b>{p.farmer.name}</b><Verified farm={p.farmer} /><span>{p.farmer.village}, {p.farmer.district}</span></Link>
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
