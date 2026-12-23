import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Field, Notice, Photo } from '../components/ui'
import { STORE } from '../config'
import { rupees } from '../lib/format'
import { PAYMENT_METHODS, type PaymentMethod } from '../lib/payments'
import { useAuth, useShop, useTitle } from '../lib/store'
import { friendlyError, supabase } from '../lib/supabase'
import type { OrderSummary } from '../lib/types'
import { emptyForm, normalisePhone, STATES, validateCheckout, type CheckoutForm } from '../lib/validation'

export const LAST_ORDER_KEY = 'matcha-grove-last-order'

export default function Checkout() {
  const { lines, subtotal, status, error: shopError, reload, clearCart, setCartOpen } = useShop()
  const { session, profile } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState<CheckoutForm>(emptyForm)
  const [errors, setErrors] = useState<ReturnType<typeof validateCheckout>>({})
  const [method, setMethod] = useState<PaymentMethod['id']>('cod')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  useTitle(`Checkout | ${STORE.name}`)

  // One reference per cart: pressing the button twice can never create two orders.
  const cartKey = lines.map((l) => `${l.product.id}:${l.quantity}`).join()
  const requestId = useMemo(() => (cartKey ? crypto.randomUUID() : ''), [cartKey])

  useEffect(() => {
    setForm((f) => ({
      ...f, name: f.name || profile?.full_name || '', phone: f.phone || profile?.phone || '', email: f.email || session?.user.email || '',
    }))
  }, [profile, session])

  const bind = (key: keyof CheckoutForm) => ({
    name: key, value: form[key], error: errors[key],
    onChange: (e: { target: { value: string } }) => {
      setForm({ ...form, [key]: e.target.value })
      if (errors[key]) setErrors({ ...errors, [key]: undefined })
    },
  })

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    const found = validateCheckout(form)
    setErrors(found)
    setFailure('')
    if (Object.keys(found).length) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    setBusy(true)
    const { data, error } = await supabase.rpc('place_order', {
      p_client_request_id: requestId,
      p_items: lines.map((l) => ({ product_id: l.product.id, quantity: l.quantity })),
      p_customer: { ...form, phone: normalisePhone(form.phone) },
      p_payment_method: method,
    })
    void reload() // Stock has changed, or was not what this page showed.
    if (error) {
      setFailure(friendlyError(error))
      setBusy(false)
      return
    }
    const order = data as OrderSummary
    try { sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order)) } catch { /* the page still receives it below */ }
    await navigate(`/order/${order.order_number}`, { state: order, replace: true })
    clearCart()
  }

  if (status === 'error') return <div className="wrap page"><h1>Checkout</h1><Notice>{shopError} <button type="button" className="text-btn" onClick={() => void reload()}>Try again</button></Notice></div>
  if (status === 'loading') return <div className="wrap page"><h1>Checkout</h1><p className="muted" role="status">Loading your cart…</p></div>
  if (!lines.length) return <div className="wrap page empty"><h1>Your cart is empty</h1><p>Add something green and come back.</p><Link className="btn" to="/shop">Browse the shop</Link></div>

  const blocked = lines.some((l) => l.tooMany)
  return (
    <div className="wrap page">
      <h1>Checkout</h1>
      {STORE.demoMode && <Notice tone="info">This is a demo store. Your order is saved so you can see how it works, but nothing will be shipped or charged.</Notice>}
      <form ref={formRef} className="checkout" onSubmit={(e) => void submit(e)} noValidate>
        <div>
          <fieldset><legend>Contact</legend>
            {!session && <p className="muted small">Ordering as a guest. <Link to="/account">Sign in</Link> to keep your orders in one place.</p>}
            <Field label="Full name" autoComplete="name" maxLength={100} {...bind('name')} />
            <div className="two">
              <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
              <Field label="Mobile number" type="tel" autoComplete="tel" placeholder="98765 43210" hint="You need this to track your order." {...bind('phone')} />
            </div>
          </fieldset>
          <fieldset><legend>Delivery address</legend>
            <Field label="House number and street" autoComplete="address-line1" maxLength={200} {...bind('address_line1')} />
            <Field label="Area or landmark (optional)" autoComplete="address-line2" maxLength={200} {...bind('address_line2')} />
            <div className="two">
              <Field label="City or town" autoComplete="address-level2" maxLength={80} {...bind('city')} />
              <Field label="PIN code" inputMode="numeric" autoComplete="postal-code" maxLength={6} {...bind('pincode')} />
            </div>
            <Field label="State" error={errors.state}>{(a) => (
              <select {...a} name="state" autoComplete="address-level1" value={form.state} onChange={bind('state').onChange}>
                <option value="">Choose a state</option>{STATES.map((s) => <option key={s}>{s}</option>)}
              </select>)}</Field>
            <Field label="Note for us (optional)">{(a) => <textarea {...a} name="notes" rows={2} maxLength={500} value={form.notes} onChange={bind('notes').onChange} />}</Field>
          </fieldset>
          <fieldset><legend>Payment</legend>
            <div className="methods">{PAYMENT_METHODS.map((m) => (
              <label key={m.id} className={m.available ? '' : 'off'}>
                <input type="radio" name="payment" value={m.id} checked={method === m.id} disabled={!m.available} onChange={() => setMethod(m.id)} />
                <span><strong>{m.label}</strong><small>{m.detail}</small></span>
              </label>))}</div>
          </fieldset>
        </div>
        <aside className="summary" aria-label="Order summary">
          <h2>Your order</h2>
          <ul className="cart-lines">{lines.map(({ product: p, quantity, tooMany }) => (
            <li key={p.id}><Photo src={p.image_url} alt="" sizes="80px" />
              <div><p className="line-name">{p.name}</p><p className="muted small">Quantity {quantity}</p>
                {tooMany && <p className="field-error">{p.stock ? `Only ${p.stock} left.` : 'Sold out.'}</p>}</div>
              <strong>{rupees(p.price_inr * quantity)}</strong></li>))}</ul>
          <button type="button" className="text-btn" onClick={() => setCartOpen(true)}>Edit cart</button>
          <dl><div><dt>Subtotal</dt><dd>{rupees(subtotal)}</dd></div><div><dt>Delivery</dt><dd>Free</dd></div><div className="total"><dt>Total</dt><dd>{rupees(subtotal)}</dd></div></dl>
          {failure && <Notice>{failure}</Notice>}
          <button className="btn wide" disabled={busy || blocked}>{busy ? 'Placing your order…' : method === 'cod' ? 'Place order' : 'Place demo order'}</button>
        </aside>
      </form>
    </div>
  )
}
