import { useEffect } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import Footer from './components/Footer'
import Header from './components/Header'
import { ToastProvider } from './components/Toast'
import { byId } from './data/products'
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

function PageEffects() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    const product = byId(pathname.replace('/product/', ''))
    document.title = (product ? product.name + ' · ' : '') + 'BUBU Snacks'
  }, [pathname])
  return null
}

export default function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <PageEffects />
        <div className="mock-note"><div className="wrap"><span>Mock design for review. Prices, nutrition, claims and copy are placeholders.</span></div></div>
        <Header />
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/product/:id" element={<ProductPage />} />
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
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <Footer />
      </ToastProvider>
    </HashRouter>
  )
}
