import { BadgeCheck, CalendarDays, Heart, Plus, Sprout, Truck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAct, useAuth, useCart, useDeliveryTerms, useToast, useWishlist } from '../hooks'
import { ago, money, shortDay } from '../lib/format'
import { services } from '../services'
import type { Farmer, ProductView } from '../types'
import { Photo } from './Photo'
import { Stars } from './ui'

export const per = (unit: string) => `/ ${unit}`

export const Verified = ({ farm }: { farm: Farmer }) => (
  <span className="farm-name">{farm.farm}{farm.verified && <BadgeCheck size={15} aria-label="Verified farm" />}</span>
)

/** Saves a product for later. Guests are sent to log in, and people who do not buy never see it. */
export function SaveButton({ p }: { p: ProductView }) {
  const { user } = useAuth()
  const go = useNavigate()
  const saved = !!useWishlist().data?.includes(p.id)
  const toggle = useAct(() => services.wishlist.toggle(p.id), saved ? `${p.name} removed from your wishlist` : `${p.name} saved to your wishlist`)
  if (user && user.role !== 'customer' && user.role !== 'business') return null
  return (
    <button type="button" className={`save ${saved ? 'on' : ''}`} aria-pressed={saved} aria-label={`Save ${p.name}`} disabled={toggle.isPending}
      onClick={() => (user ? toggle.mutate(undefined) : go('/login', { state: { from: `/product/${p.id}` } }))}><Heart size={19} aria-hidden /></button>
  )
}

export function ProductCard({ p }: { p: ProductView }) {
  const delivery = useDeliveryTerms()
  const cart = useCart()
  const toast = useToast()
  return (
    <article className="product">
      <div className="pic">
        <Link to={`/product/${p.id}`} tabIndex={-1} aria-hidden="true"><Photo art={p.art} w={360} h={300} /></Link>
        {p.organic && <span className="tag">Organic</span>}
        {p.stock === 0 ? <span className="tag out">Sold out</span> : p.stock <= p.lowAt && <span className="tag low">Only {p.stock} left</span>}
        <SaveButton p={p} />
      </div>
      <div className="info">
        <h3><Link to={`/product/${p.id}`}>{p.name}</Link></h3>
        <Stars value={p.rating} count={p.ratingCount} />
        <p className="line"><Sprout size={15} aria-hidden /><Verified farm={p.farmer} /></p>
        <p className="line"><CalendarDays size={15} aria-hidden />{p.category === 'Dairy and eggs' ? 'Collected' : 'Harvested'} {ago(p.harvested)}</p>
        {p.stock > 0 && delivery && <p className="line arrives"><Truck size={15} aria-hidden />Get it by {shortDay(delivery.arrives)}</p>}
        <div className="buy">
          <p><b>{money(p.pricePaise)}</b> <span>{per(p.unit)}</span></p>
          <button type="button" className="add" disabled={!p.stock} aria-label={`Add ${p.name} to cart`} onClick={() => { cart.add(p.id, 1, p.stock); toast(`${p.name} added to your cart`) }}><Plus size={20} /></button>
        </div>
      </div>
    </article>
  )
}
