import type { Session } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { buildLines, parseSavedCart, setQuantity, subtotal, type CartItems, type CartLine } from './cart'
import { friendlyError, supabase } from './supabase'
import type { Product, Profile } from './types'

/* ---------- Products and cart ---------- */

interface Shop {
  products: Product[]
  status: 'loading' | 'ready' | 'error'
  error: string
  reload: () => Promise<void>
  lines: CartLine[]
  count: number
  subtotal: number
  setQty: (id: string, quantity: number) => void
  clearCart: () => void
  cartOpen: boolean
  setCartOpen: (open: boolean) => void
}

const ShopContext = createContext<Shop | null>(null)
const CART_KEY = 'matcha-grove-cart'

function readCart() {
  try { return parseSavedCart(localStorage.getItem(CART_KEY)) } catch { return {} }
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [status, setStatus] = useState<Shop['status']>('loading')
  const [error, setError] = useState('')
  const [items, setItems] = useState<CartItems>(readCart)
  const [cartOpen, setCartOpen] = useState(false)

  const reload = useCallback(async () => {
    const { data, error } = await supabase.from('products').select('*').eq('active', true).order('sort_order').order('name')
    if (error) {
      setError(friendlyError(error))
      setStatus((s) => (s === 'ready' ? s : 'error'))
      return
    }
    setProducts(data as Product[])
    setStatus('ready')
  }, [])

  useEffect(() => { void reload() }, [reload])

  useEffect(() => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)) } catch { /* private browsing: the cart lasts for this visit */ }
  }, [items])

  // Keeps the cart the same across open tabs.
  useEffect(() => {
    const sync = (e: StorageEvent) => { if (e.key === CART_KEY) setItems(parseSavedCart(e.newValue)) }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const setQty = useCallback((id: string, q: number) => setItems((i) => setQuantity(i, id, q)), [])
  const clearCart = useCallback(() => setItems({}), [])

  const value = useMemo(() => {
    const lines = buildLines(items, products)
    return {
      products, status, error, lines, reload, setQty, clearCart, cartOpen, setCartOpen,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: subtotal(lines),
    }
  }, [items, products, status, error, reload, setQty, clearCart, cartOpen])

  return <ShopContext value={value}>{children}</ShopContext>
}

export function useShop() {
  const c = useContext(ShopContext)
  if (!c) throw new Error('useShop needs ShopProvider')
  return c
}

/* ---------- Account ---------- */

interface Auth {
  ready: boolean
  session: Session | null
  profile: Profile | null
  profileError: string
  recovering: boolean
  finishRecovery: () => void
  reloadProfile: () => Promise<void>
}

const AuthContext = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [profileError, setProfileError] = useState('')
  const [sessionReady, setSessionReady] = useState(false)
  const [recovering, setRecovering] = useState(false)
  const userId = session?.user.id

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      setSessionReady(true)
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      if (event === 'SIGNED_OUT') setRecovering(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const reloadProfile = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase.from('profiles').select('id, full_name, phone, role').eq('id', userId).single()
    setProfileError(error ? friendlyError(error) : '')
    if (data) setProfile(data as Profile)
  }, [userId])

  useEffect(() => {
    setProfile(null)
    setProfileError('')
    void reloadProfile()
  }, [reloadProfile])

  const current = profile?.id === userId ? profile : null
  const value = useMemo(() => ({
    session, profile: current, profileError, recovering, reloadProfile,
    ready: sessionReady && (!userId || Boolean(current) || Boolean(profileError)),
    finishRecovery: () => setRecovering(false),
  }), [session, current, profileError, recovering, reloadProfile, sessionReady, userId])

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth() {
  const c = useContext(AuthContext)
  if (!c) throw new Error('useAuth needs AuthProvider')
  return c
}

/* ---------- Page title ---------- */

export function useTitle(title: string) {
  useEffect(() => { document.title = title }, [title])
}
