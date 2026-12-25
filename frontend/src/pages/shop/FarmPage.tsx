import { MapPin } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { ProductCard } from '../../components/ProductCard'
import { Badge, Empty, Load } from '../../components/ui'
import { useProducts } from '../../hooks'

export function FarmPage() {
  const { id } = useParams()
  return (
    <Load q={useProducts()}>{(all) => {
      const own = all.filter((p) => p.farmerId === id)
      if (!own.length) return <div className="wrap page"><Empty title="This farm has nothing on sale" text="Check back after the next harvest." /></div>
      const f = own[0].farmer
      return (
        <div className="wrap page">
          <section className="farm-head">
            <h1>{f.farm}</h1>
            <p className="row"><MapPin size={17} aria-hidden />{f.village}, {f.district} <Badge>{f.verified ? 'Verified' : 'Not verified'}</Badge></p>
            <p>{f.about}</p><p className="muted">Run by {f.name}, growing since {f.since}</p>
          </section>
          <div className="products">{own.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </div>
      )
    }}</Load>
  )
}
