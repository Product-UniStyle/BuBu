/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, type ReactNode } from 'react'
import { byId } from '../data/products'
import { useStored } from '../lib/useStored'

type WishlistValue = { wish: string[]; toggleWish: (id: string) => void }

const WishlistContext = createContext<WishlistValue | null>(null)

const isWish = (v: unknown) => Array.isArray(v) && v.every(id => byId(id))

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [wish, setWish] = useStored<string[]>('bubu-wish', [], isWish)
  const toggleWish = (id: string) =>
    setWish(w => (w.includes(id) ? w.filter(x => x !== id) : [...w, id]))
  return <WishlistContext value={{ wish, toggleWish }}>{children}</WishlistContext>
}

export function useWishlist() {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider')
  return ctx
}
