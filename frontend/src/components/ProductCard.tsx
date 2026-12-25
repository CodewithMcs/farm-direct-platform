import { BadgeCheck, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCart, useToast } from '../hooks'
import { ago, money } from '../lib/format'
import type { ProductView } from '../types'
import { artTint, ProduceArt } from './ProduceArt'
import { Stars } from './ui'

export const Verified = ({ farm }: { farm: { farm: string; verified: boolean } }) => (
  <span className="farm-name">{farm.farm}{farm.verified && <BadgeCheck size={15} aria-label="Verified farm" />}</span>
)

export function ProductCard({ p }: { p: ProductView }) {
  const cart = useCart()
  const toast = useToast()
  return (
    <article className="product">
      <Link to={`/product/${p.id}`} className="pic" style={{ background: artTint(p.art) }} aria-label={p.name}>
        <ProduceArt name={p.art} />
        {p.organic && <span className="tag">Organic</span>}
        {p.stock === 0 ? <span className="tag out">Sold out</span> : p.stock <= p.lowAt && <span className="tag low">Only {p.stock} left</span>}
      </Link>
      <div className="info">
        <h3><Link to={`/product/${p.id}`}>{p.name}</Link></h3>
        <Verified farm={p.farmer} />
        <div className="meta"><Stars value={p.rating} count={p.ratingCount} />{Date.now() - +new Date(p.harvested) < 4 * 86_400_000 && <span>{p.category === 'Dairy and eggs' ? 'Collected' : 'Picked'} {ago(p.harvested)}</span>}</div>
        <div className="buy">
          <p><b>{money(p.pricePaise)}</b> <span>{/^\d/.test(p.unit) ? 'for' : 'per'} {p.unit}</span></p>
          <button type="button" className="add" disabled={!p.stock} aria-label={`Add ${p.name} to cart`} onClick={() => { cart.add(p.id, 1, p.stock); toast(`${p.name} added to your cart`) }}><Plus size={20} /></button>
        </div>
      </div>
    </article>
  )
}
