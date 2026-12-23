import { Link } from 'react-router'
import { maxFor } from '../lib/cart'
import { rupees } from '../lib/format'
import { useShop } from '../lib/store'
import type { Product } from '../lib/types'
import { Icon, Notice, Photo } from './ui'

export const stockLabel = (p: Product) =>
  p.stock === 0 ? 'Sold out' : p.stock <= p.low_stock_threshold ? `Only ${p.stock} left` : ''

export function ProductCard({ product: p, sizes = '(max-width: 700px) 50vw, 25vw' }: { product: Product; sizes?: string }) {
  const { lines, setQty, setCartOpen } = useShop()
  const inCart = lines.find((l) => l.product.id === p.id)?.quantity ?? 0
  const full = inCart >= maxFor(p)
  const label = stockLabel(p)
  return (
    <article className="card">
      <div className="card-photo">
        <Photo src={p.image_url} alt="" sizes={sizes} />
        {label && <span className={`tag ${p.stock ? '' : 'out'}`}>{label}</span>}
      </div>
      <div className="card-body">
        <div>
          <h3><Link to={`/shop/${p.slug}`}>{p.name}</Link></h3>
          <p className="muted small">{p.short_description}</p>
        </div>
        <div className="card-foot">
          <span className="price">{rupees(p.price_inr)}</span>
          <button type="button" className="add" disabled={full} aria-label={p.stock === 0 ? `${p.name} is sold out` : full ? `All available ${p.name} are in your cart` : `Add ${p.name} to cart`}
            onClick={() => { setQty(p.id, inCart + 1); setCartOpen(true) }}><Icon name="plus" /></button>
        </div>
      </div>
    </article>
  )
}

/** Shared loading and error states for product lists. */
export function ProductsState({ count = 4 }: { count?: number }) {
  const { status, error, reload } = useShop()
  if (status === 'error') return <Notice>{error} <button type="button" className="text-btn" onClick={() => void reload()}>Try again</button></Notice>
  return (
    <div className="grid" role="status" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => <div key={i} className="card skeleton"><div className="card-photo" /><div className="bar" /><div className="bar short" /></div>)}
    </div>
  )
}
