import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Field, Icon, Modal, Notice, OrderReceipt, Photo, StatusTag } from '../components/ui'
import { STORE } from '../config'
import { dateTime, rupees } from '../lib/format'
import { useAuth, useShop, useTitle } from '../lib/store'
import { friendlyError, supabase } from '../lib/supabase'
import { CATEGORIES, ORDER_STATUSES, STATUS_LABEL, type AdminOrder, type Category, type OrderStatus, type Product } from '../lib/types'

const ORDER_LIMIT = 200

// This screen only decides what to show. Database rules decide what each account can read or change.
export default function Admin() {
  const { ready, session, profile, profileError } = useAuth()
  useTitle(`Admin | ${STORE.name}`)
  if (!ready) return <div className="wrap page"><p className="muted" role="status">Checking your access…</p></div>
  if (!session) return <div className="wrap page empty"><h1>Admin</h1><p>Sign in with an admin account to manage orders and stock.</p><Link className="btn" to="/account">Sign in</Link></div>
  if (profile?.role !== 'admin') return <div className="wrap page empty"><h1>Admins only</h1><p>{profileError || `${session.user.email} is not an admin. The README explains how to give an account the admin role.`}</p><Link className="btn" to="/">Back to the store</Link></div>
  return <Dashboard />
}

function Dashboard() {
  const { reload: reloadShop } = useShop()
  const [tab, setTab] = useState<'orders' | 'products'>('orders')
  const [orders, setOrders] = useState<AdminOrder[] | null>(null)
  const [products, setProducts] = useState<Product[] | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [o, p] = await Promise.all([
      supabase.from('orders').select('*, items:order_items(*)').order('created_at', { ascending: false }).limit(ORDER_LIMIT),
      supabase.from('products').select('*').order('sort_order').order('name'),
    ])
    const failed = o.error ?? p.error
    setError(failed ? friendlyError(failed) : '')
    if (o.data) setOrders(o.data as AdminOrder[])
    if (p.data) setProducts(p.data as Product[])
    void reloadShop()
  }, [reloadShop])
  useEffect(() => { void load() }, [load])

  const open = orders?.filter((o) => o.status === 'placed' || o.status === 'confirmed').length
  const low = products?.filter((p) => p.active && p.stock <= p.low_stock_threshold).length
  const cash = orders?.filter((o) => o.payment_method === 'cod' && o.payment_status === 'pending' && o.status !== 'cancelled').reduce((n, o) => n + o.total_inr, 0)

  return (
    <div className="wrap page admin">
      <div className="section-head"><h1>Admin</h1><button type="button" className="btn ghost" onClick={() => void load()}>Refresh</button></div>
      {error && <Notice>{error}</Notice>}
      <dl className="stats">
        <div><dt>Orders to send</dt><dd>{open ?? '–'}</dd></div>
        <div><dt>Low or sold out</dt><dd>{low ?? '–'}</dd></div>
        <div><dt>Cash to collect</dt><dd>{cash === undefined ? '–' : rupees(cash)}</dd></div>
      </dl>
      <div className="chips" role="group" aria-label="Admin section">
        <button type="button" aria-pressed={tab === 'orders'} onClick={() => setTab('orders')}>Orders</button>
        <button type="button" aria-pressed={tab === 'products'} onClick={() => setTab('products')}>Products and stock</button>
      </div>
      {tab === 'orders'
        ? orders ? <Orders orders={orders} reload={load} /> : !error && <p className="muted" role="status">Loading orders…</p>
        : products ? <Products products={products} reload={load} /> : !error && <p className="muted" role="status">Loading products…</p>}
    </div>
  )
}

function Orders({ orders, reload }: { orders: AdminOrder[]; reload: () => Promise<void> }) {
  const [filter, setFilter] = useState<OrderStatus | ''>('')
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState('')
  const [cancelling, setCancelling] = useState<AdminOrder | null>(null)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const q = query.trim().toLowerCase()
  const shown = orders.filter((o) => (!filter || o.status === filter) && (!q || `${o.order_number} ${o.customer_name} ${o.phone} ${o.city}`.toLowerCase().includes(q)))

  async function update(order: AdminOrder, status: OrderStatus) {
    setCancelling(null); setMessage(null); setBusy(order.id)
    const { data, error } = await supabase.from('orders').update({ status }).eq('id', order.id).select('id')
    setMessage(error || !data?.length
      ? { ok: false, text: error ? friendlyError(error) : 'Nothing was changed. Your admin access may have been removed.' }
      : { ok: true, text: `${order.order_number} is now ${STATUS_LABEL[status].toLowerCase()}.` })
    await reload()
    setBusy('')
  }

  return <section aria-label="Orders">
    <div className="filters">
      <div className="search"><Icon name="search" /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Order number, name, mobile or city" aria-label="Search orders" /></div>
      <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value as OrderStatus | '')}>
        <option value="">All statuses</option>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
    </div>
    {message && <Notice tone={message.ok ? 'success' : 'error'}>{message.text}</Notice>}
    {orders.length === ORDER_LIMIT && <p className="muted small">Showing the latest {ORDER_LIMIT} orders. Older ones are in Supabase.</p>}
    {!shown.length && <p className="muted blank">{orders.length ? 'No orders match.' : 'No orders yet. New ones appear here when you refresh.'}</p>}
    {shown.map((o) => (
      <details className="order" key={o.id}>
        <summary><span><strong>{o.customer_name}</strong><small>{o.order_number} · {dateTime(o.created_at)}</small></span><span className="order-total">{rupees(o.total_inr)}</span><StatusTag status={o.status} /></summary>
        <div className="order-body">
          <div>
            <address>{o.customer_name}<br />{o.address_line1}{o.address_line2 && <><br />{o.address_line2}</>}<br />{o.city}, {o.state} {o.pincode}<br /><a href={`tel:+91${o.phone}`}>{o.phone}</a><br /><a href={`mailto:${o.email}`}>{o.email}</a></address>
            {o.notes && <p className="order-note">“{o.notes}”</p>}
            {o.status === 'cancelled'
              ? <p className="muted small">Cancelled. The items are back in stock.</p>
              : <Field label="Order status">{(a) => <select {...a} value={o.status} disabled={busy === o.id} onChange={(e) => { const s = e.target.value as OrderStatus; if (s === 'cancelled') setCancelling(o); else void update(o, s) }}>
                {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>}</Field>}
          </div>
          <OrderReceipt order={o} />
        </div>
      </details>))}
    <Modal open={!!cancelling} onClose={() => setCancelling(null)} className="popup small-popup" label="Cancel order">
      {cancelling && <><h2>Cancel this order?</h2><p>{cancelling.order_number} for {cancelling.customer_name} will be cancelled and its items go back in stock. This cannot be undone.</p>
        <div className="actions"><button type="button" className="btn danger" onClick={() => void update(cancelling, 'cancelled')}>Cancel order</button><button type="button" className="btn ghost" onClick={() => setCancelling(null)}>Keep order</button></div></>}
    </Modal>
  </section>
}

function Products({ products, reload }: { products: Product[]; reload: () => Promise<void> }) {
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const [message, setMessage] = useState('')
  return <section aria-label="Products">
    <div className="filters"><p className="muted">{products.length} products</p><button type="button" className="btn" onClick={() => setEditing('new')}>Add product</button></div>
    {message && <Notice tone="success">{message}</Notice>}
    <ul className="stock">{products.map((p) => (
      <li key={p.id} className={p.active ? '' : 'hidden-product'}>
        <Photo src={p.image_url} alt="" sizes="72px" />
        <div><strong>{p.name}</strong><small className="muted">{CATEGORIES[p.category]} · {rupees(p.price_inr)}{!p.active && ' · Hidden from shop'}</small></div>
        <span className={p.stock <= p.low_stock_threshold ? 'stock-low' : ''}>{p.stock} in stock</span>
        <button type="button" className="btn ghost" onClick={() => { setMessage(''); setEditing(p) }} aria-label={`Edit ${p.name}`}>Edit</button>
      </li>))}</ul>
    <Modal open={!!editing} onClose={() => setEditing(null)} className="popup" label={editing === 'new' ? 'Add product' : 'Edit product'}>
      {editing && <ProductForm product={editing === 'new' ? null : editing} close={() => setEditing(null)} saved={async (text) => { setEditing(null); setMessage(text); await reload() }} refresh={reload} />}
    </Modal>
  </section>
}

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

function ProductForm({ product, close, saved, refresh }: { product: Product | null; close: () => void; saved: (text: string) => Promise<void>; refresh: () => Promise<void> }) {
  const start = useMemo(() => ({
    name: product?.name ?? '', category: product?.category ?? 'powder' as Category, unit: product?.unit ?? '',
    price: String(product?.price_inr ?? ''), stock: String(product?.stock ?? '0'), low: String(product?.low_stock_threshold ?? '5'),
    short: product?.short_description ?? '', description: product?.description ?? '', highlights: product?.highlights.join('\n') ?? '',
    image: product?.image_url ?? '', active: product?.active ?? true,
  }), [product])
  const [f, setF] = useState(start)
  const [errors, setErrors] = useState<Partial<Record<keyof typeof f, string>>>({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const bind = (key: Exclude<keyof typeof f, 'active'>) => ({ value: f[key], error: errors[key], onChange: (e: { target: { value: string } }) => { setF({ ...f, [key]: e.target.value }); setErrors({ ...errors, [key]: undefined }) } })
  const whole = (v: string) => /^\d{1,7}$/.test(v.trim())

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found: typeof errors = {}
    if (f.name.trim().length < 2 || !slugify(f.name)) found.name = 'Enter a product name.'
    if (!whole(f.price) || +f.price < 1 || +f.price > 1_000_000) found.price = 'Enter whole rupees, 1 or more.'
    if (!whole(f.stock)) found.stock = 'Enter 0 or more.'
    if (!whole(f.low)) found.low = 'Enter 0 or more.'
    if (f.image.trim() && !/^(https:\/\/|\/)\S+$/.test(f.image.trim())) found.image = 'Use a link that starts with https:// or /images/.'
    setErrors(found); setFailure('')
    if (Object.keys(found).length) return
    const row: Partial<Product> = {
      name: f.name.trim(), category: f.category, unit: f.unit.trim(), price_inr: +f.price, low_stock_threshold: +f.low,
      short_description: f.short.trim(), description: f.description.trim(), image_url: f.image.trim(), active: f.active,
      highlights: f.highlights.split('\n').map((h) => h.trim()).filter(Boolean),
    }
    const stockChanged = f.stock !== start.stock
    if (!product || stockChanged) row.stock = +f.stock
    setBusy(true)
    if (product) {
      let q = supabase.from('products').update(row).eq('id', product.id)
      // If someone ordered while this form was open, saving the old count would undo that sale.
      if (stockChanged) q = q.eq('stock', product.stock)
      const { data, error } = await q.select('id')
      setBusy(false)
      if (error) return setFailure(friendlyError(error))
      if (!data.length) { setFailure('Stock changed while this was open, probably because of a new order. Close this, check the new count and edit again.'); return void refresh() }
      return saved(`${row.name} was saved.`)
    }
    const { error } = await supabase.from('products').insert({ ...row, slug: slugify(f.name) })
    setBusy(false)
    if (error) return setFailure(friendlyError(error))
    return saved(`${row.name} was added.`)
  }

  return <form onSubmit={(e) => void submit(e)} noValidate className="stack">
    <div className="drawer-head"><h2>{product ? 'Edit product' : 'Add product'}</h2><button type="button" className="icon-btn" onClick={close} aria-label="Close"><Icon name="close" /></button></div>
    <Field label="Name" maxLength={120} {...bind('name')} />
    <div className="three-fields">
      <Field label="Price (₹)" inputMode="numeric" {...bind('price')} />
      <Field label="In stock" inputMode="numeric" {...bind('stock')} />
      <Field label="Low stock at" inputMode="numeric" {...bind('low')} />
    </div>
    <div className="two">
      <Field label="Category">{(a) => <select {...a} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as Category })}>{Object.entries(CATEGORIES).map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>}</Field>
      <Field label="Size" placeholder="30 g tin" maxLength={60} {...bind('unit')} />
    </div>
    <Field label="Short description" maxLength={200} {...bind('short')} />
    <Field label="Full description">{(a) => <textarea {...a} rows={4} maxLength={3000} value={f.description} onChange={bind('description').onChange} />}</Field>
    <Field label="Highlights, one per line">{(a) => <textarea {...a} rows={3} value={f.highlights} onChange={bind('highlights').onChange} />}</Field>
    <Field label="Photo link" {...bind('image')} />
    <label className="check"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />Show in the shop</label>
    {failure && <Notice>{failure}</Notice>}
    <div className="actions"><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button><button type="button" className="btn ghost" onClick={close}>Close</button></div>
  </form>
}
