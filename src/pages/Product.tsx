import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ProductCard, ProductsState, stockLabel } from '../components/ProductCard'
import { Photo, Quantity } from '../components/ui'
import { STORE } from '../config'
import { maxFor } from '../lib/cart'
import { rupees } from '../lib/format'
import { useShop, useTitle } from '../lib/store'
import { CATEGORIES, type Product as P } from '../lib/types'

export default function Product() {
  const { slug } = useParams()
  const { products, status } = useShop()
  const product = products.find((p) => p.slug === slug)
  useTitle(product ? `${product.name} | ${STORE.name}` : STORE.name)
  if (status !== 'ready') return <div className="wrap page"><ProductsState count={2} /></div>
  if (!product) return (
    <div className="wrap page empty"><h1>We could not find that product</h1><p>It may have been taken off the menu.</p><Link to="/shop" className="btn">Back to the shop</Link></div>
  )
  return <Detail key={product.id} product={product} others={products.filter((p) => p.id !== product.id).slice(0, 3)} />
}

function Detail({ product: p, others }: { product: P; others: P[] }) {
  const { lines, setQty, setCartOpen } = useShop()
  const [quantity, setLocal] = useState(1)
  const inCart = lines.find((l) => l.product.id === p.id)?.quantity ?? 0
  const room = maxFor(p) - inCart
  return (
    <div className="wrap page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/shop">Shop</Link> / <Link to={`/shop?category=${p.category}`}>{CATEGORIES[p.category]}</Link></nav>
      <div className="detail">
        <div className="detail-photo"><Photo src={p.image_url} alt={p.name} sizes="(max-width: 800px) 100vw, 50vw" eager /></div>
        <div className="detail-text">
          <h1>{p.name}</h1>
          <p className="detail-price"><strong>{rupees(p.price_inr)}</strong><span className="muted">{p.unit}</span></p>
          <p>{p.description || p.short_description}</p>
          {p.highlights.length > 0 && <ul className="ticks">{p.highlights.map((h) => <li key={h}>{h}</li>)}</ul>}
          {p.stock > 0 ? <>
            <div className="buy">
              <Quantity value={Math.min(quantity, Math.max(room, 1))} max={room} label={p.name} onChange={setLocal} />
              <button type="button" className="btn" disabled={room < 1} onClick={() => { setQty(p.id, inCart + Math.min(quantity, room)); setLocal(1); setCartOpen(true) }}>Add to cart</button>
            </div>
            <p className="muted small" role="status">{room < 1 ? 'You already have the most we can sell you in your cart.' : stockLabel(p) || 'In stock'}{inCart > 0 && room > 0 && ` · ${inCart} in your cart`}</p>
          </> : <p className="notice info">Sold out for now. Please check back soon.</p>}
        </div>
      </div>
      {others.length > 0 && <section className="more"><h2>Goes well with</h2><div className="grid three">{others.map((o) => <ProductCard key={o.id} product={o} />)}</div></section>}
    </div>
  )
}
