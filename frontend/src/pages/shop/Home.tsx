import { Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { artTint, HarvestScene, ProduceArt } from '../../components/ProduceArt'
import { ProductCard, Verified } from '../../components/ProductCard'
import { Button, Load } from '../../components/ui'
import { useProducts } from '../../hooks'
import { PLATFORM_FEE } from '../../lib/pricing'
import { CATEGORIES } from '../../types'

export const categoryArt = { Vegetables: 'tomato', Fruits: 'mango', 'Leafy greens': 'spinach', 'Grains and spices': 'rice', 'Dairy and eggs': 'milk' } as const

export function Home() {
  const products = useProducts()
  const go = useNavigate()
  const [q, setQ] = useState('')
  return (
    <>
      <section className="hero">
        <HarvestScene />
        <div className="wrap">
          <div className="hero-text">
            <h1>Picked this morning. Yours by tomorrow.</h1>
            <p>Order from named farms across Tamil Nadu. {100 - PLATFORM_FEE * 100}% of the produce price goes to the grower.</p>
            <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); go(`/shop?q=${encodeURIComponent(q.trim())}`) }}>
              <Search size={20} aria-hidden /><input type="search" aria-label="Search produce" placeholder="What are you cooking?" value={q} onChange={(e) => setQ(e.target.value)} /><Button type="submit" kind="sun">Search</Button>
            </form>
          </div>
        </div>
      </section>
      <nav className="cats wrap" aria-label="Categories">
        {CATEGORIES.map((c) => <Link key={c} to={`/shop?category=${encodeURIComponent(c)}`} style={{ background: artTint(categoryArt[c]) }}><ProduceArt name={categoryArt[c]} /><span>{c}</span></Link>)}
      </nav>
      <Load q={products}>{(all) => {
        const fresh = all.filter((p) => p.stock > 0).sort((a, b) => b.harvested.localeCompare(a.harvested)).slice(0, 8)
        const farms = [...new Map(all.map((p) => [p.farmerId, p.farmer])).values()].filter((f) => f.verified)
        return (
          <>
            <section className="wrap block">
              <header className="block-head"><h2>Fresh from the field</h2><Link to="/shop">See all produce</Link></header>
              <div className="products">{fresh.map((p) => <ProductCard key={p.id} p={p} />)}</div>
            </section>
            <section className="farms-band"><div className="wrap block">
              <header className="block-head"><h2>The people who grow it</h2></header>
              <div className="farms">{farms.map((f) => {
                const grows = all.filter((p) => p.farmerId === f.id).slice(0, 3)
                return (
                  <Link key={f.id} to={`/farm/${f.id}`} className="farm">
                    <div>{grows.map((p) => <span key={p.id} style={{ background: artTint(p.art) }}><ProduceArt name={p.art} /></span>)}</div>
                    <h3>{f.name}</h3><Verified farm={f} /><p>{f.village}, {f.district}. Growing since {f.since}.</p>
                  </Link>
                )
              })}</div>
            </div></section>
          </>
        )
      }}</Load>
    </>
  )
}
