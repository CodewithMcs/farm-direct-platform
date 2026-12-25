import { useSearchParams } from 'react-router-dom'
import { ProductCard } from '../../components/ProductCard'
import { Button, Empty, Load, PageHead } from '../../components/ui'
import { useProducts } from '../../hooks'
import { plural } from '../../lib/format'
import { CATEGORIES, type ProductView } from '../../types'

const sorts: Record<string, [string, (a: ProductView, b: ProductView) => number]> = {
  fresh: ['Freshest first', (a, b) => b.harvested.localeCompare(a.harvested)],
  rating: ['Best rated', (a, b) => b.rating - a.rating],
  low: ['Price: low to high', (a, b) => a.pricePaise - b.pricePaise],
  high: ['Price: high to low', (a, b) => b.pricePaise - a.pricePaise],
}

export function Shop() {
  const products = useProducts()
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? ''
  const set = (k: string, v: string) => { const next = new URLSearchParams(params); if (v) next.set(k, v); else next.delete(k); setParams(next, { replace: true }) }
  const q = get('q').toLowerCase()
  const category = get('category')
  return (
    <div className="wrap page">
      <PageHead title={category || (q ? `Results for “${get('q')}”` : 'All produce')} />
      <div className="chips" role="group" aria-label="Category">
        {['', ...CATEGORIES].map((c) => <button key={c} type="button" aria-pressed={category === c} onClick={() => set('category', c)}>{c || 'Everything'}</button>)}
      </div>
      <div className="tools">
        <label className="toggle"><input type="checkbox" checked={!!get('organic')} onChange={(e) => set('organic', e.target.checked ? '1' : '')} />Organic</label>
        <label className="toggle"><input type="checkbox" checked={!!get('verified')} onChange={(e) => set('verified', e.target.checked ? '1' : '')} />Verified farms</label>
        <label className="toggle"><input type="checkbox" checked={!!get('stock')} onChange={(e) => set('stock', e.target.checked ? '1' : '')} />In stock</label>
        <select aria-label="Sort by" value={get('sort') || 'fresh'} onChange={(e) => set('sort', e.target.value)}>{Object.entries(sorts).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}</select>
      </div>
      <Load q={products}>{(all) => {
        const list = all
          .filter((p) => (!category || p.category === category) && (!q || `${p.name} ${p.farmer.farm} ${p.farmer.name} ${p.farmer.district} ${p.category}`.toLowerCase().includes(q))
            && (!get('organic') || p.organic) && (!get('verified') || p.farmer.verified) && (!get('stock') || p.stock > 0))
          .sort((sorts[get('sort')] ?? sorts.fresh)[1])
        return list.length ? <><p className="muted">{plural(list.length, 'item')}</p><div className="products">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div></>
          : <Empty title="No produce matches" text="Try a shorter search or remove a filter."><Button kind="quiet" onClick={() => setParams({})}>Clear everything</Button></Empty>
      }}</Load>
    </div>
  )
}
