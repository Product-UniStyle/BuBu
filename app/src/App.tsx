import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import Footer from './components/Footer'
import Header from './components/Header'
import { ToastProvider } from './components/Toast'
import { useProducts } from './context/ProductsContext'
import AboutPage from './pages/AboutPage'
import AccountPage from './pages/AccountPage'
import CartPage from './pages/CartPage'
import CheckoutPage from './pages/CheckoutPage'
import ConfirmPage from './pages/ConfirmPage'
import ContactPage from './pages/ContactPage'
import FaqPage from './pages/FaqPage'
import HomePage from './pages/HomePage'
import LegalPage from './pages/LegalPage'
import LunchboxPage from './pages/LunchboxPage'
import NotFoundPage from './pages/NotFoundPage'
import ProductPage from './pages/ProductPage'
import ShopPage from './pages/ShopPage'
import WishlistPage from './pages/WishlistPage'
import { AdminProvider } from './pages/admin/AdminContext'
import AdminPage from './pages/admin/AdminPage'

function PageEffects() {
  const { pathname } = useLocation()
  const { products } = useProducts()
  useEffect(() => {
    window.scrollTo(0, 0)
    const slug = pathname.startsWith('/product/') ? pathname.replace('/product/', '') : ''
    const product = products.find(p => p.slug === slug)
    document.title = (product ? product.name + ' · ' : '') + 'BUBU Snacks'
  }, [pathname, products])
  return null
}

function AdminRoute() {
  return (
    <AdminProvider>
      <AdminPage />
    </AdminProvider>
  )
}

function AppShell() {
  const { pathname } = useLocation()
  const isAdmin = pathname.startsWith('/admin')
  return (
    <>
      <PageEffects />
      {!isAdmin && <Header />}
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="/lunchbox" element={<LunchboxPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/confirm" element={<ConfirmPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faqs" element={<FaqPage />} />
          <Route path="/shipping" element={<LegalPage key="shipping" page="shipping" />} />
          <Route path="/returns" element={<LegalPage key="returns" page="returns" />} />
          <Route path="/privacy" element={<LegalPage key="privacy" page="privacy" />} />
          <Route path="/terms" element={<LegalPage key="terms" page="terms" />} />
          <Route path="/admin" element={<AdminRoute />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {!isAdmin && <Footer />}
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AppShell />
      </ToastProvider>
    </BrowserRouter>
  )
}
