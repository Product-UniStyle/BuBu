/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { byId, unit } from '../data/products'
import { orderTotals } from '../lib/pricing'
import { useStored } from '../lib/useStored'

export type CartLine = { id: string; pack: string; q: number }
export type Address = { name: string; phone: string; emirate: string; area: string; street: string; notes: string }
export type Order = { no: string; total: number; area: string }

type CartValue = {
  cart: CartLine[]
  count: number
  totals: ReturnType<typeof orderTotals>
  addToCart: (id: string, pack?: string, q?: number) => void
  changeQty: (index: number, delta: number) => void
  removeLine: (index: number) => void
  coupon: string | null
  applyCoupon: (code: string) => boolean
  address: Address | null
  setAddress: (a: Address) => void
  order: Order | null
  placeOrder: () => void
}

const CartContext = createContext<CartValue | null>(null)

// Drops a saved cart that names products which no longer exist.
const isCart = (v: unknown) =>
  Array.isArray(v) && v.every(l => l && byId(l.id) && typeof l.pack === 'string' && l.q > 0)

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useStored<CartLine[]>('bubu-cart', [], isCart)
  const [coupon, setCoupon] = useState<string | null>(null)
  const [address, setAddress] = useState<Address | null>(null)
  const [order, setOrder] = useState<Order | null>(null)

  const sub = cart.reduce((a, l) => a + unit(byId(l.id)!, l.pack) * l.q, 0)
  const totals = orderTotals(sub, coupon !== null)

  const value: CartValue = {
    cart,
    count: cart.reduce((a, l) => a + l.q, 0),
    totals,
    addToCart: (id, pack = '1', q = 1) =>
      setCart(c =>
        c.some(l => l.id === id && l.pack === pack)
          ? c.map(l => (l.id === id && l.pack === pack ? { ...l, q: l.q + q } : l))
          : [...c, { id, pack, q }],
      ),
    changeQty: (index, delta) =>
      setCart(c => c.map((l, i) => (i === index ? { ...l, q: l.q + delta } : l)).filter(l => l.q > 0)),
    removeLine: index => setCart(c => c.filter((_, i) => i !== index)),
    coupon,
    applyCoupon: code => {
      const ok = code.trim().toUpperCase() === 'BUBU10'
      setCoupon(ok ? 'BUBU10' : null)
      return ok
    },
    address,
    setAddress,
    order,
    placeOrder: () => {
      if (!address || !cart.length) return
      setOrder({
        no: 'BU' + Math.floor(100000 + Math.random() * 900000),
        total: totals.total,
        area: address.area,
      })
      setCart([])
      setCoupon(null)
    },
  }
  return <CartContext value={value}>{children}</CartContext>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
