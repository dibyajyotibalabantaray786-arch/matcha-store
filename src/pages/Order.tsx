import { useState, type FormEvent } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { Field, Notice, OrderReceipt, StatusTag } from '../components/ui'
import { STORE } from '../config'
import { dateTime } from '../lib/format'
import { useAuth, useTitle } from '../lib/store'
import { friendlyError, supabase } from '../lib/supabase'
import type { OrderSummary } from '../lib/types'
import { isPhone, normalisePhone } from '../lib/validation'
import { LAST_ORDER_KEY } from './Checkout'

function lastOrder(number?: string): OrderSummary | null {
  try {
    const o = JSON.parse(sessionStorage.getItem(LAST_ORDER_KEY) ?? 'null') as OrderSummary | null
    return o?.order_number === number ? o : null
  } catch { return null }
}

export function OrderPlaced() {
  const { number } = useParams()
  const { state } = useLocation()
  const { session } = useAuth()
  const [order] = useState(() => (state as OrderSummary | null) ?? lastOrder(number))
  useTitle(`Order ${number} | ${STORE.name}`)
  if (!order) return <Track initial={number} />
  return (
    <div className="wrap page narrow">
      <h1>Your order is in</h1>
      <p>Order number <strong className="order-no">{order.order_number}</strong>. Keep it with your mobile number: together they let you <Link to={`/track?order=${order.order_number}`}>track the order</Link>.</p>
      {STORE.demoMode && <Notice tone="info">This is a demo store, so nothing will be shipped or charged.</Notice>}
      <OrderReceipt order={order} />
      <div className="actions"><Link to="/shop" className="btn">Keep shopping</Link>{session && <Link to="/account" className="text-btn">See all your orders</Link>}</div>
    </div>
  )
}

export function Track({ initial }: { initial?: string }) {
  const { search } = useLocation()
  const [number, setNumber] = useState(initial ?? new URLSearchParams(search).get('order') ?? '')
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState<{ number?: string; phone?: string }>({})
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const [order, setOrder] = useState<OrderSummary | null>(null)
  useTitle(`Track an order | ${STORE.name}`)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found = { number: number.trim() ? undefined : 'Enter your order number.', phone: isPhone(phone) ? undefined : 'Enter the 10-digit mobile number used for the order.' }
    setErrors(found); setFailure(''); setOrder(null)
    if (found.number || found.phone) return
    setBusy(true)
    const { data, error } = await supabase.rpc('track_order', { p_order_number: number, p_phone: normalisePhone(phone) })
    setBusy(false)
    if (error) setFailure(friendlyError(error))
    else if (!data) setFailure('No order matches that number and mobile. Check both and try again.')
    else setOrder(data as OrderSummary)
  }

  return (
    <div className="wrap page narrow">
      <h1>Track an order</h1>
      <form onSubmit={(e) => void submit(e)} noValidate className="stack">
        <Field label="Order number" placeholder="MG-…" value={number} error={errors.number} onChange={(e) => setNumber(e.target.value)} autoCapitalize="characters" />
        <Field label="Mobile number" type="tel" autoComplete="tel" value={phone} error={errors.phone} onChange={(e) => setPhone(e.target.value)} />
        <button className="btn" disabled={busy}>{busy ? 'Looking…' : 'Find order'}</button>
      </form>
      {failure && <Notice>{failure}</Notice>}
      {order && <section className="tracked" aria-live="polite"><h2>{order.order_number} <StatusTag status={order.status} /></h2><p className="muted small">Placed {dateTime(order.created_at)}</p><OrderReceipt order={order} /></section>}
    </div>
  )
}
