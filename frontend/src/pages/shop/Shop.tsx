import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ProductCard } from '../../components/ProductCard'
import { Button, CardsLoading, Empty, Load, PageHead, Pager } from '../../components/ui'
import { useProducts } from '../../hooks'
import { money, plural } from '../../lib/format'
import { CATEGORIES, type ProductView } from '../../types'

const PAGE = 12
const sorts: Record<string, [string, (a: ProductView, b: ProductView) => number]> = {
  fresh: ['Freshest first', (a, b) => b.harvested.localeCompare(a.harvested)],
  rating: ['Best rated', (a, b) => b.rating - a.rating],
  low: ['Price: low to high', (a, b) => a.pricePaise - b.pricePaise],
  high: ['Price: high to low', (a, b) => b.pricePaise - a.pricePaise],
}
const toggles: [key: string, label: string, test: (p: ProductView) => boolean][] = [
  ['organic', 'Organic only', (p) => p.organic], ['verified', 'Verified farms', (p) => p.farmer.verified], ['stock', 'In stock', (p) => p.stock > 0],
]
const prices: [value: string, label: string, max: number][] = [['', 'Any price', Infinity], ['50', `Up to ${money(5000)}`, 5000], ['100', `Up to ${money(10000)}`, 10000], ['200', `Up to ${money(20000)}`, 20000]]

export function Shop() {
  const products = useProducts()
  const [params, setParams] = useSearchParams()
  const [open, setOpen] = useState(false)
  const get = (k: string) => params.get(k) ?? ''
  /** Any filter change goes back to the first page. */
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    if (v) next.set(k, v); else next.delete(k)
    setParams(next, { replace: true })
  }
  const q = get('q').toLowerCase()
  const category = get('category')
  const max = prices.find(([v]) => v === get('price'))?.[2] ?? Infinity
  const active = toggles.filter(([k]) => get(k)).length + (max < Infinity ? 1 : 0)
  return (
    <div className="wrap page">
      <PageHead title={category || (q ? `Results for “${get('q')}”` : 'All produce')} text="Straight from named farms, with the harvest date on every item." />
      <div className="chips" role="group" aria-label="Category">
        {['', ...CATEGORIES].map((c) => <button key={c} type="button" aria-pressed={category === c} onClick={() => set('category', c)}>{c || 'Everything'}</button>)}
      </div>
      <div className="shop-grid">
        <aside className={`filters ${open ? 'open' : ''}`} aria-label="Filters">
          <fieldset><legend>Show</legend>{toggles.map(([k, label]) => <label key={k} className="toggle"><input type="checkbox" checked={!!get(k)} onChange={(e) => set(k, e.target.checked ? '1' : '')} />{label}</label>)}</fieldset>
          <fieldset><legend>Price</legend>{prices.map(([v, label]) => <label key={v} className="toggle"><input type="radio" name="price" checked={get('price') === v} onChange={() => set('price', v)} />{label}</label>)}</fieldset>
          {active > 0 && <Button small kind="quiet" onClick={() => setParams(category ? { category } : {})}>Clear filters</Button>}
        </aside>
        <Load q={products} wait={<CardsLoading n={9} />}>{(all) => {
          const list = all
            .filter((p) => (!category || p.category === category) && (!q || `${p.name} ${p.farmer.farm} ${p.farmer.name} ${p.farmer.district} ${p.category}`.toLowerCase().includes(q)) && p.pricePaise <= max && toggles.every(([k, , test]) => !get(k) || test(p)))
            .sort((sorts[get('sort')] ?? sorts.fresh)[1])
          const pages = Math.ceil(list.length / PAGE)
          const page = Math.min(Math.max(Number(get('page')) - 1, 0) || 0, Math.max(pages - 1, 0))
          return (
            <div>
              <div className="shop-bar">
                <span className="muted">{plural(list.length, 'item')}</span>
                <Button small kind="quiet" icon={SlidersHorizontal} className="filter-btn" aria-expanded={open} onClick={() => setOpen(!open)}>Filters{active > 0 && ` (${active})`}</Button>
                <select aria-label="Sort by" value={get('sort') || 'fresh'} onChange={(e) => set('sort', e.target.value)}>{Object.entries(sorts).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}</select>
              </div>
              {list.length ? <div className="products">{list.slice(page * PAGE, (page + 1) * PAGE).map((p) => <ProductCard key={p.id} p={p} />)}</div>
                : <Empty title="No produce matches" text="Try a shorter search or remove a filter."><Button kind="quiet" onClick={() => setParams({})}>Clear everything</Button></Empty>}
              <Pager page={page} pages={pages} onPage={(n) => { const next = new URLSearchParams(params); next.set('page', String(n + 1)); setParams(next); window.scrollTo(0, 0) }} />
            </div>
          )
        }}</Load>
      </div>
    </div>
  )
}
