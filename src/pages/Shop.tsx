import { useSearchParams } from 'react-router'
import { ProductCard, ProductsState } from '../components/ProductCard'
import { Icon } from '../components/ui'
import { STORE } from '../config'
import { useShop, useTitle } from '../lib/store'
import { CATEGORIES, type Category } from '../lib/types'

export default function Shop() {
  const { products, status } = useShop()
  const [params, setParams] = useSearchParams()
  useTitle(`Shop | ${STORE.name}`)
  const query = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const sort = params.get('sort') ?? ''
  const inStock = params.get('stock') === '1'
  const set = (key: string, value: string) => setParams((p) => { if (value) p.set(key, value); else p.delete(key); return p }, { replace: true, preventScrollReset: true })

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = products.filter((p) => {
    const text = `${p.name} ${p.short_description} ${p.description} ${CATEGORIES[p.category]}`.toLowerCase()
    return (!category || p.category === category) && (!inStock || p.stock > 0) && words.every((w) => text.includes(w))
  })
  if (sort === 'low') shown.sort((a, b) => a.price_inr - b.price_inr)
  if (sort === 'high') shown.sort((a, b) => b.price_inr - a.price_inr)

  return (
    <div className="wrap page">
      <h1>The shop</h1>
      <div className="filters">
        <div className="search"><Icon name="search" /><input type="search" value={query} onChange={(e) => set('q', e.target.value)} placeholder="Search, e.g. strawberry" aria-label="Search products" /></div>
        <div className="chips" role="group" aria-label="Category">
          {[['', 'All'], ...Object.entries(CATEGORIES)].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={category === id} onClick={() => set('category', id as Category | '')}>{label}</button>
          ))}
        </div>
        <label className="check"><input type="checkbox" checked={inStock} onChange={(e) => set('stock', e.target.checked ? '1' : '')} />In stock</label>
        <select value={sort} onChange={(e) => set('sort', e.target.value)} aria-label="Sort products">
          <option value="">Our order</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
        </select>
      </div>
      {status !== 'ready' ? <ProductsState /> : <>
        <p className="muted small" role="status">{shown.length} {shown.length === 1 ? 'product' : 'products'}</p>
        {shown.length
          ? <div className="grid">{shown.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          : <div className="empty"><h2>No match</h2><p>Nothing fits those filters.</p><button type="button" className="btn" onClick={() => setParams({}, { replace: true })}>Clear filters</button></div>}
      </>}
    </div>
  )
}
