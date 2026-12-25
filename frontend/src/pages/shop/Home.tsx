import { ArrowRight, BadgeCheck, CalendarDays, IndianRupee, MessageSquareText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Photo } from '../../components/Photo'
import { ProductCard } from '../../components/ProductCard'
import { CardsLoading, Load } from '../../components/ui'
import { useAuth, useHarvests, useProducts } from '../../hooks'
import { amount, date } from '../../lib/format'
import { PLATFORM_FEE } from '../../lib/pricing'
import { CATEGORIES } from '../../types'
import { FarmCard } from './farms'

const categoryArt = { Vegetables: 'carrot', Fruits: 'mango', 'Leafy greens': 'spinach', 'Grains and spices': 'rice', 'Dairy and eggs': 'eggs' } as const
const promises = [
  { icon: CalendarDays, title: 'A harvest date on everything', text: 'You see when it was picked before you buy it.' },
  { icon: IndianRupee, title: `${100 - PLATFORM_FEE * 100}% to the farmer`, text: 'Of the produce price. We keep the rest to run the platform.' },
  { icon: BadgeCheck, title: 'Farms we have checked', text: 'A tick means an admin has verified the farm.' },
  { icon: MessageSquareText, title: 'Problems get answered', text: 'Report one from your order and follow it to the end.' },
]

export function Home() {
  const { user } = useAuth()
  const products = useProducts()
  const harvests = useHarvests()
  return (
    <>
      <section className="hero"><div className="wrap">
        <div className="hero-text">
          <h1>Straight from the farm, picked for you</h1>
          <p>Vegetables, fruit, rice and dairy from named farms across Tamil Nadu, delivered with the farmer’s name on every item.</p>
          <div className="row"><Link className="btn primary big" to="/shop">Shop fresh produce <ArrowRight size={18} aria-hidden /></Link><Link className="btn quiet big" to="/farms">Meet the farms</Link></div>
        </div>
        <div className="collage">
          <Photo scene="crate" w={760} h={560} alt="A wooden crate of tomatoes, okra, shallots and herbs" eager />
          <Photo scene="field" w={320} h={340} alt="A woman lifting paddy seedlings in a wet field" eager />
        </div>
      </div></section>

      <nav className="cats wrap" aria-label="Categories">
        {CATEGORIES.map((c) => <Link key={c} to={`/shop?category=${encodeURIComponent(c)}`}><Photo art={categoryArt[c]} w={120} /><span>{c}</span></Link>)}
      </nav>

      <section className="wrap block">
        <header className="block-head"><h2>Fresh from the field</h2><Link to="/shop">See all produce <ArrowRight size={16} aria-hidden /></Link></header>
        <Load q={products} wait={<CardsLoading />}>{(all) => <div className="products">{all.filter((p) => p.stock > 0).sort((a, b) => b.harvested.localeCompare(a.harvested)).slice(0, 8).map((p) => <ProductCard key={p.id} p={p} />)}</div>}</Load>
      </section>

      <section className="promise"><ul className="wrap">{promises.map(({ icon: Icon, title, text }) => <li key={title}><i><Icon size={22} aria-hidden /></i><h3>{title}</h3><p>{text}</p></li>)}</ul></section>

      {!!harvests.data?.length && (
        <section className="wrap block">
          <header className="block-head"><h2>Ready to pick soon</h2></header>
          <ul className="soon">{harvests.data.slice(0, 5).map((h) => (
            <li key={h.id}><Link to={`/product/${h.productId}`}><Photo art={h.art} w={300} h={200} /><b>{h.productName}</b><span>{h.farmName}</span><strong><CalendarDays size={15} aria-hidden />{date(h.date)}</strong><small>About {amount(h.qty, h.unit)}</small></Link></li>
          ))}</ul>
        </section>
      )}

      <Load q={products} rows={2}>{(all) => {
        const farms = [...new Map(all.map((p) => [p.farmerId, p.farmer])).values()].filter((f) => f.verified).slice(0, 3)
        return <section className="wrap block"><header className="block-head"><h2>The people who grow it</h2><Link to="/farms">All farms <ArrowRight size={16} aria-hidden /></Link></header><div className="farms">{farms.map((f) => <FarmCard key={f.id} farm={f} products={all} />)}</div></section>
      }}</Load>

      <section className="wrap"><div className="b2b">
        <div><h2>Buying for a kitchen or a shop?</h2><p>Get bulk prices, agree a rate with a farmer and set the delivery day.</p><Link className="btn sun big" to={user?.role === 'business' ? '/business/source' : '/login'}>{user?.role === 'business' ? 'Open the wholesale catalogue' : 'Log in as a business'}</Link></div>
        <Photo scene="basket" w={640} h={360} alt="A wicker basket of tomatoes, carrots and cabbage on a garden path" />
      </div></section>
    </>
  )
}
