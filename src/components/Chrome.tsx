import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { STORE } from '../config'
import { maxFor } from '../lib/cart'
import { rupees } from '../lib/format'
import { useAuth, useShop } from '../lib/store'
import { Icon, Mark, Modal, Notice, Photo, Quantity } from './ui'

const links = [
  { to: '/shop', label: 'Shop' },
  { to: '/#whisk', label: 'How to whisk' },
  { to: '/#story', label: 'Why matcha' },
  { to: '/#faq', label: 'Questions' },
]

export function Header() {
  const { count, setCartOpen } = useShop()
  const { session, profile } = useAuth()
  const [menu, setMenu] = useState(false)
  const location = useLocation()
  useEffect(() => setMenu(false), [location])

  return (
    <header className="header">
      <a className="skip" href="#main">Skip to content</a>
      <div className="wrap header-row">
        <button type="button" className="icon-btn menu-btn" onClick={() => setMenu(true)} aria-label="Open menu"><Icon name="menu" /></button>
        <Link to="/" className="logo"><Mark />{STORE.name}</Link>
        <nav className="nav" aria-label="Main">
          {links.map((l) => l.to === '/shop'
            ? <NavLink key={l.to} to={l.to}>{l.label}</NavLink>
            : <Link key={l.to} to={l.to}>{l.label}</Link>)}
        </nav>
        <div className="header-actions">
          {profile?.role === 'admin' && <NavLink to="/admin" className="admin-link">Admin</NavLink>}
          <Link to="/account" className="icon-btn" aria-label={session ? 'Your account' : 'Sign in'}><Icon name="user" /></Link>
          <button type="button" className="icon-btn" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
            <Icon name="bag" />{count > 0 && <span className="badge" key={count}>{count}</span>}
          </button>
        </div>
      </div>
      <Modal open={menu} onClose={() => setMenu(false)} className="menu" label="Menu">
        <div className="drawer-head"><Link to="/" className="logo" onClick={() => setMenu(false)}><Mark />{STORE.name}</Link>
          <button type="button" className="icon-btn" onClick={() => setMenu(false)} aria-label="Close menu"><Icon name="close" /></button></div>
        <nav aria-label="Mobile">
          {[...links, { to: '/track', label: 'Track an order' }, { to: '/account', label: session ? 'Your account' : 'Sign in' },
            ...(profile?.role === 'admin' ? [{ to: '/admin', label: 'Admin' }] : [])]
            .map((l) => <Link key={l.to} to={l.to} onClick={() => setMenu(false)}>{l.label}</Link>)}
        </nav>
      </Modal>
    </header>
  )
}

export function CartDrawer() {
  const { lines, subtotal, setQty, cartOpen, setCartOpen, status, error } = useShop()
  const navigate = useNavigate()
  const close = () => setCartOpen(false)
  const go = (to: string) => { close(); navigate(to) }
  const blocked = lines.some((l) => l.tooMany)

  return (
    <Modal open={cartOpen} onClose={close} className="drawer" label="Your cart">
      <div className="drawer-head"><h2>Your cart</h2>
        <button type="button" className="icon-btn" onClick={close} aria-label="Close cart"><Icon name="close" /></button></div>
      {status === 'error' && <Notice>{error}</Notice>}
      {status === 'loading' && <p className="muted">Loading your cart…</p>}
      {status === 'ready' && lines.length === 0 && (
        <div className="empty">
          <img src="/images/topdown-560.webp" alt="" />
          <h3>Nothing here yet</h3>
          <p>Start with a tin of powder, or try a latte first.</p>
          <button type="button" className="btn" onClick={() => go('/shop')}>Browse the shop</button>
        </div>
      )}
      {lines.length > 0 && <>
        <ul className="cart-lines">
          {lines.map(({ product: p, quantity, tooMany }) => (
            <li key={p.id}>
              <Photo src={p.image_url} alt="" sizes="80px" />
              <div>
                <p className="line-name">{p.name}</p>
                <p className="muted small">{p.unit}</p>
                {tooMany && <p className="field-error">{p.stock ? `Only ${p.stock} left. Lower the quantity.` : 'Sold out. Remove it to check out.'}</p>}
                <div className="line-foot">
                  <Quantity value={quantity} max={maxFor(p)} label={p.name} removable onChange={(q) => setQty(p.id, q)} />
                  <button type="button" className="text-btn" onClick={() => setQty(p.id, 0)} aria-label={`Remove ${p.name}`}>Remove</button>
                </div>
              </div>
              <strong>{rupees(p.price_inr * quantity)}</strong>
            </li>
          ))}
        </ul>
        <div className="drawer-foot">
          <p className="subtotal"><span>Subtotal</span><strong aria-live="polite">{rupees(subtotal)}</strong></p>
          <p className="muted small">Delivery is free.</p>
          <button type="button" className="btn wide" disabled={blocked} onClick={() => go('/checkout')}>Check out</button>
          <button type="button" className="text-btn center" onClick={close}>Keep shopping</button>
        </div>
      </>}
    </Modal>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <p className="footer-lead">Take the slow five minutes.</p>
        <nav aria-label="Shop"><h2>Shop</h2>
          <Link to="/shop?category=powder">Matcha powder</Link><Link to="/shop?category=latte">Lattes</Link><Link to="/shop?category=kit">Kits</Link></nav>
        <nav aria-label="Help"><h2>Help</h2>
          <Link to="/track">Track an order</Link><Link to="/#faq">Questions</Link><Link to="/account">Your account</Link>
          {STORE.supportEmail && <a href={`mailto:${STORE.supportEmail}`}>{STORE.supportEmail}</a>}</nav>
      </div>
      <p className="wordmark" aria-hidden="true">{STORE.name}</p>
      <div className="wrap footer-base">
        <span>© {new Date().getFullYear()} {STORE.name}</span>
        {STORE.demoMode && <span>Demo store: orders are saved, but nothing is shipped or charged.</span>}
      </div>
    </footer>
  )
}
