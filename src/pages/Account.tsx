import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Field, Notice, OrderReceipt, StatusTag } from '../components/ui'
import { STORE } from '../config'
import { dateTime } from '../lib/format'
import { useAuth, useTitle } from '../lib/store'
import { friendlyError, supabase } from '../lib/supabase'
import type { OrderSummary } from '../lib/types'
import { isEmail, isPhone, normalisePhone } from '../lib/validation'

const MIN_PASSWORD = 8

export default function Account() {
  const { ready, session, recovering } = useAuth()
  useTitle(`Your account | ${STORE.name}`)
  if (!ready) return <div className="wrap page"><p className="muted" role="status">Loading your account…</p></div>
  if (session && recovering) return <NewPassword />
  return session ? <Dashboard userId={session.user.id} /> : <SignIn />
}

function SignIn() {
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>('in')
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState<Partial<typeof f>>({})
  const [busy, setBusy] = useState(false)
  // Failed email links come back with the reason in the address.
  const [failure, setFailure] = useState(() => /error_code=/.test(location.hash) ? 'That email link has expired or was already used. Request a new one below.' : '')
  const [done, setDone] = useState('')
  const change = (key: keyof typeof f) => (e: { target: { value: string } }) => { setF({ ...f, [key]: e.target.value }); setErrors({ ...errors, [key]: undefined }) }
  const change_mode = (m: typeof mode) => { setMode(m); setErrors({}); setFailure(''); setDone('') }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found: Partial<typeof f> = {}
    if (mode === 'up' && f.name.trim().length < 2) found.name = 'Enter your name.'
    if (!isEmail(f.email)) found.email = 'Enter an email address like name@example.com.'
    if (mode === 'in' && !f.password) found.password = 'Enter your password.'
    if (mode === 'up' && f.password.length < MIN_PASSWORD) found.password = `Use at least ${MIN_PASSWORD} characters.`
    setErrors(found); setFailure(''); setDone('')
    if (Object.keys(found).length) return
    setBusy(true)
    const email = f.email.trim()
    const redirect = `${location.origin}/account`
    if (mode === 'in') {
      const { error } = await supabase.auth.signInWithPassword({ email, password: f.password })
      if (error) setFailure(friendlyError(error))
    } else if (mode === 'up') {
      const { data, error } = await supabase.auth.signUp({ email, password: f.password, options: { data: { full_name: f.name.trim() }, emailRedirectTo: redirect } })
      if (error) setFailure(friendlyError(error))
      else if (!data.session) setDone(`We sent a confirmation link to ${email}. Open it to finish. If you already have an account, sign in instead.`)
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect })
      if (error) setFailure(friendlyError(error))
      else setDone(`If ${email} has an account, a reset link is on its way.`)
    }
    setBusy(false)
  }

  return (
    <div className="wrap page account-in">
      <div>
        <h1>{mode === 'in' ? 'Welcome back' : mode === 'up' ? 'Create an account' : 'Reset your password'}</h1>
        <form className="stack" onSubmit={(e) => void submit(e)} noValidate key={mode}>
          {mode === 'up' && <Field label="Full name" autoComplete="name" maxLength={100} value={f.name} onChange={change('name')} error={errors.name} />}
          <Field label="Email" type="email" autoComplete="email" value={f.email} onChange={change('email')} error={errors.email} />
          {mode !== 'reset' && <Field label="Password" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={f.password} onChange={change('password')} error={errors.password} hint={mode === 'up' ? `At least ${MIN_PASSWORD} characters.` : undefined} />}
          {failure && <Notice>{failure}</Notice>}
          {done && <Notice tone="success">{done}</Notice>}
          <button className="btn" disabled={busy}>{busy ? 'One moment…' : mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create account' : 'Send reset link'}</button>
        </form>
        <p className="switch">
          {mode !== 'in' && <button type="button" className="text-btn" onClick={() => change_mode('in')}>Sign in instead</button>}
          {mode !== 'up' && <button type="button" className="text-btn" onClick={() => change_mode('up')}>Create an account</button>}
          {mode === 'in' && <button type="button" className="text-btn" onClick={() => change_mode('reset')}>Forgot password?</button>}
        </p>
        <p className="muted small">Ordered as a guest? <Link to="/track">Track it with your order number</Link>.</p>
      </div>
      <img src="/images/kit.webp" alt="" />
    </div>
  )
}

function NewPassword() {
  const { finishRecovery } = useAuth()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (password.length < MIN_PASSWORD) return setError(`Use at least ${MIN_PASSWORD} characters.`)
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) setError(friendlyError(error))
    else finishRecovery()
  }
  return (
    <div className="wrap page narrow"><h1>Choose a new password</h1>
      <form className="stack" onSubmit={(e) => void submit(e)} noValidate>
        <Field label="New password" type="password" autoComplete="new-password" value={password} error={error} onChange={(e) => { setPassword(e.target.value); setError('') }} />
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
      </form></div>
  )
}

function Dashboard({ userId }: { userId: string }) {
  const { session, profile, profileError, reloadProfile } = useAuth()
  const [orders, setOrders] = useState<(OrderSummary & { id: string })[] | null>(null)
  const [ordersError, setOrdersError] = useState('')
  const [name, setName] = useState(profile?.full_name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [phoneError, setPhoneError] = useState('')
  const [saved, setSaved] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setOrdersError('')
    // Filtered here as well as by database rules, because admins may read every order.
    const { data, error } = await supabase.from('orders').select('*, items:order_items(*)').eq('user_id', userId).order('created_at', { ascending: false }).limit(50)
    if (error) setOrdersError(friendlyError(error))
    else setOrders(data)
  }, [userId])
  useEffect(() => { void load() }, [load])

  async function save(e: FormEvent) {
    e.preventDefault()
    setSaved(null)
    if (phone && !isPhone(phone)) return setPhoneError('Enter a 10-digit Indian mobile number.')
    setBusy(true)
    const { error } = await supabase.from('profiles').update({ full_name: name.trim(), phone: normalisePhone(phone) }).eq('id', userId)
    setBusy(false)
    setSaved(error ? { ok: false, text: friendlyError(error) } : { ok: true, text: 'Saved. We fill these in for you at checkout.' })
    if (!error) void reloadProfile()
  }

  return (
    <div className="wrap page">
      <div className="section-head"><div><h1>Your account</h1><p className="muted">{session?.user.email}</p></div>
        <div className="actions">{profile?.role === 'admin' && <Link className="btn" to="/admin">Open admin</Link>}
          <button type="button" className="btn ghost" onClick={() => void supabase.auth.signOut({ scope: 'local' })}>Sign out</button></div></div>
      {profileError && <Notice>{profileError} <button type="button" className="text-btn" onClick={() => void reloadProfile()}>Try again</button></Notice>}
      <div className="account-grid">
        <section><h2>Orders</h2>
          {ordersError && <Notice>{ordersError} <button type="button" className="text-btn" onClick={() => void load()}>Try again</button></Notice>}
          {!orders && !ordersError && <p className="muted" role="status">Loading orders…</p>}
          {orders?.length === 0 && <p className="muted">No orders yet. Orders you place while signed in show up here. <Link to="/shop">Browse the shop</Link></p>}
          {orders?.map((o) => <details className="order" key={o.id}><summary><span><strong>{o.order_number}</strong><small>{dateTime(o.created_at)}</small></span><StatusTag status={o.status} /></summary><OrderReceipt order={o} /></details>)}
        </section>
        <section><h2>Your details</h2>
          <form className="stack" onSubmit={(e) => void save(e)} noValidate>
            <Field label="Full name" autoComplete="name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
            <Field label="Mobile number" type="tel" autoComplete="tel" value={phone} error={phoneError} onChange={(e) => { setPhone(e.target.value); setPhoneError('') }} />
            {saved && <Notice tone={saved.ok ? 'success' : 'error'}>{saved.text}</Notice>}
            <button className="btn" disabled={busy || !profile}>{busy ? 'Saving…' : 'Save details'}</button>
          </form>
        </section>
      </div>
    </div>
  )
}
