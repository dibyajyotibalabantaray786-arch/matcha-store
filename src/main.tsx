import '@fontsource/gloock'
import '@fontsource-variable/hanken-grotesk'
import { lazy, StrictMode, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router'
import { CartDrawer, Footer, Header } from './components/Chrome'
import { STORE } from './config'
import { AuthProvider, ShopProvider, useTitle } from './lib/store'
import Account from './pages/Account'
import Checkout from './pages/Checkout'
import Home from './pages/Home'
import { OrderPlaced, Track } from './pages/Order'
import Product from './pages/Product'
import Shop from './pages/Shop'
import './styles.css'

const Admin = lazy(() => import('./pages/Admin'))

function NotFound() {
  useTitle(`Page not found | ${STORE.name}`)
  return <div className="wrap page empty"><h1>This page wandered off</h1><p>The link may be old or mistyped.</p><Link to="/" className="btn">Go home</Link></div>
}

function ScrollManager() {
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    const target = hash && !hash.includes('=') ? document.getElementById(hash.slice(1)) : null
    if (target) target.scrollIntoView()
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash, key === 'default' ? '' : hash && key])
  return null
}

function App() {
  return <>
    <Header />
    <ScrollManager />
    <main id="main" tabIndex={-1}>
      <Suspense fallback={<div className="wrap page"><p className="muted" role="status">Loading…</p></div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/shop/:slug" element={<Product />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order/:number" element={<OrderPlaced />} />
          <Route path="/track" element={<Track />} />
          <Route path="/account" element={<Account />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </main>
    <Footer />
    <CartDrawer />
  </>
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter><AuthProvider><ShopProvider><App /></ShopProvider></AuthProvider></BrowserRouter></StrictMode>,
)
