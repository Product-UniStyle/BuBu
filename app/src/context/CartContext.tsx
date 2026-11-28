/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, fils, packFor, type Address, type Order, type Quote } from '../lib/api'
import { orderTotals } from '../lib/pricing'
import { useStored } from '../lib/useStored'
import { useAuth } from './AuthContext'
import { useProducts } from './ProductsContext'

export type { Address } from '../lib/api'

export type CartLine = { slug: string; packKey: string; qty: number }

export type Totals = { sub: number; disc: number; ship: number; cod: number; vat: number; total: number }

export type PlacedOrder = { no: string; total: number; area: string }

type CartValue = {
  cart: CartLine[]
  count: number
  totals: Totals
  quoteError: string | null
  quoting: boolean
  addToCart: (slug: string, packKey?: string, qty?: number) => void
  changeQty: (index: number, delta: number) => void
  removeLine: (index: number) => void
  coupon: string | null
  couponPercent: number
  applyCoupon: (code: string) => Promise<boolean>
  removeCoupon: () => void
  address: Address | null
  setAddress: (a: Address) => void
  order: PlacedOrder | null
  placeOrder: (email: string) => Promise<Order>
}

const CartContext = createContext<CartValue | null>(null)

const randomKey = () =>
  (globalThis.crypto?.randomUUID?.() ?? `k-${Date.now()}-${Math.random().toString(36).slice(2)}`)

const isCart = (v: unknown) =>
  Array.isArray(v) && v.every(l => l && typeof l.slug === 'string' && typeof l.packKey === 'string' && l.qty > 0)

function localTotals(sub: number, percent: number): Totals {
  const totals = orderTotals(sub, percent)
  return { sub: totals.sub, disc: totals.disc, ship: totals.ship, cod: totals.cod, vat: totals.vat, total: totals.total }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, token } = useAuth()
  const { products } = useProducts()
  const [cart, setCart] = useStored<CartLine[]>('bubu-cart', [], isCart)
  const [coupon, setCoupon] = useState<string | null>(null)
  const [quote, setQuote] = useState<Quote | null>(null)
  const [quoting, setQuoting] = useState(false)
  const [quoteError, setQuoteError] = useState<string | null>(null)
  const [address, setAddress] = useState<Address | null>(null)
  const [order, setOrder] = useState<PlacedOrder | null>(null)
  const idem = useRef(randomKey())
  const cartKey = useMemo(() => JSON.stringify(cart), [cart])

  const items = useMemo(() => cart.map(l => ({ slug: l.slug, packKey: l.packKey, qty: l.qty })), [cart])

  // A new bag contents means a new order attempt (and a new idempotency key).
  useEffect(() => { idem.current = randomKey() }, [cartKey])

  useEffect(() => {
    if (!items.length) return
    let alive = true
    const timer = window.setTimeout(() => {
      setQuoting(true)
      api.quote(items, coupon)
        .then(res => { if (alive) { setQuote(res); setQuoteError(null) } })
        .catch(err => {
          if (!alive) return
          setQuote(null)
          setQuoteError(err instanceof Error ? err.message : 'Could not price your bag')
        })
        .finally(() => { if (alive) setQuoting(false) })
    }, 180)
    return () => { alive = false; window.clearTimeout(timer) }
  }, [cartKey, coupon, items])

  const localSub = cart.reduce((sum, l) => {
    const product = products.find(p => p.slug === l.slug)
    return sum + (product ? packFor(product, l.packKey).price * l.qty : 0)
  }, 0)

  const quotePercent = quote?.coupon?.percent ?? 0
  const totals: Totals = quote
    ? {
        sub: fils(quote.subtotalFils),
        disc: fils(quote.discountFils),
        ship: fils(quote.shippingFils),
        cod: fils(quote.codFeeFils),
        vat: fils(quote.vatFils),
        total: fils(quote.totalFils),
      }
    : localTotals(localSub, quotePercent)

  const applyCoupon = useCallback(async (code: string) => {
    const clean = code.trim().toUpperCase()
    if (!clean || !items.length) return false
    try {
      const res = await api.quote(items, clean)
      setQuote(res)
      setCoupon(res.coupon?.code ?? clean)
      setQuoteError(null)
      return Boolean(res.coupon)
    } catch {
      setCoupon(null)
      return false
    }
  }, [items])

  const placeOrder = useCallback(async (email: string) => {
    if (!address) throw new Error('Add a delivery address first')
    if (!cart.length) throw new Error('Your bag is empty')
    const res = await api.createOrder(
      { items, couponCode: coupon, address, email: email || user?.email },
      idem.current,
      token,
    )
    setOrder({ no: res.orderNo, total: fils(res.totalFils), area: res.address.area })
    setCart([])
    setCoupon(null)
    setQuote(null)
    idem.current = randomKey()
    return res
  }, [address, cart.length, coupon, items, setCart, token, user?.email])

  const value: CartValue = {
    cart,
    count: cart.reduce((n, l) => n + l.qty, 0),
    totals,
    quoteError: items.length ? quoteError : null,
    quoting: items.length ? quoting : false,
    addToCart: (slug, packKey = '1', qty = 1) =>
      setCart(c =>
        c.some(l => l.slug === slug && l.packKey === packKey)
          ? c.map(l => (l.slug === slug && l.packKey === packKey ? { ...l, qty: l.qty + qty } : l))
          : [...c, { slug, packKey, qty }],
      ),
    changeQty: (index, delta) =>
      setCart(c => c.map((l, i) => (i === index ? { ...l, qty: l.qty + delta } : l)).filter(l => l.qty > 0)),
    removeLine: index => setCart(c => c.filter((_, i) => i !== index)),
    coupon,
    couponPercent: quote?.coupon?.percent ?? 0,
    applyCoupon,
    removeCoupon: () => { setCoupon(null); setQuote(null) },
    address,
    setAddress,
    order,
    placeOrder,
  }
  return <CartContext value={value}>{children}</CartContext>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
