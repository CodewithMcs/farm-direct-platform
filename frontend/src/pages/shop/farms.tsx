import { MapPin } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Photo } from '../../components/Photo'
import { ProductCard, Verified } from '../../components/ProductCard'
import { Badge, CardsLoading, Empty, Load, PageHead, Stars } from '../../components/ui'
import { useProducts } from '../../hooks'
import { plural } from '../../lib/format'
import type { Farmer, ProductView } from '../../types'

/** Rating across everything a farm sells, weighted by number of reviews. */
function farmRating(own: ProductView[]) {
  const count = own.reduce((n, p) => n + p.ratingCount, 0)
  return { count, value: count ? own.reduce((n, p) => n + p.rating * p.ratingCount, 0) / count : 0 }
}

export function FarmCard({ farm, products }: { farm: Farmer; products: ProductView[] }) {
  const own = products.filter((p) => p.farmerId === farm.id)
  const rating = farmRating(own)
  return (
    <Link to={`/farm/${farm.id}`} className="farm">
      <div className="mosaic">{own.slice(0, 3).map((p, i) => <Photo key={p.id} art={p.art} w={i ? 160 : 320} h={i ? 130 : 264} />)}</div>
      <div className="farm-info">
        <h3>{farm.name}</h3><Verified farm={farm} />
        <p className="line"><MapPin size={15} aria-hidden />{farm.village}, {farm.district}</p>
        <p className="row"><Stars {...rating} /><span className="muted">{plural(own.length, 'product')}</span></p>
      </div>
    </Link>
  )
}

export function FarmsPage() {
  return (
    <div className="wrap page">
      <PageHead title="Our farms" text="Every farm sells under its own name. A tick means we have verified it." />
      <Load q={useProducts()} wait={<CardsLoading n={3} />}>{(all) => <div className="farms">{[...new Map(all.map((p) => [p.farmerId, p.farmer])).values()].map((f) => <FarmCard key={f.id} farm={f} products={all} />)}</div>}</Load>
    </div>
  )
}

export function FarmPage() {
  const { id } = useParams()
  return (
    <div className="wrap page">
      <Load q={useProducts()} wait={<CardsLoading n={4} />}>{(all) => {
        const own = all.filter((p) => p.farmerId === id)
        if (!own.length) return <Empty title="This farm has nothing on sale" text="Check back after the next harvest."><Link className="btn primary" to="/farms">See all farms</Link></Empty>
        const f = own[0].farmer
        return (
          <>
            <nav className="crumbs" aria-label="Breadcrumb"><Link to="/farms">Our farms</Link> / {f.farm}</nav>
            <section className="farm-head">
              <div>
                <h1>{f.farm}</h1>
                <p className="row"><MapPin size={17} aria-hidden />{f.village}, {f.district} <Badge>{f.verified ? 'Verified' : 'Not verified'}</Badge> <Stars {...farmRating(own)} /></p>
                <p>{f.about}</p><p className="muted">Run by {f.name}, growing since {f.since}</p>
              </div>
              <div className="mosaic">{own.slice(0, 3).map((p, i) => <Photo key={p.id} art={p.art} w={i ? 200 : 400} h={i ? 150 : 304} />)}</div>
            </section>
            <h2>On sale now</h2>
            <div className="products">{own.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </>
        )
      }}</Load>
    </div>
  )
}
