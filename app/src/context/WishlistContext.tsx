/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { api } from '../lib/api'
import { useStored } from '../lib/useStored'
import { useAuth } from './AuthContext'

type WishlistValue = { wish: string[]; toggleWish: (slug: string) => void }

const WishlistContext = createContext<WishlistValue | null>(null)

const isWish = (v: unknown) => Array.isArray(v) && v.every(id => typeof id === 'string')

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth()
  const [wish, setWish] = useStored<string[]>('bubu-wish', [], isWish)
  const wishRef = useRef(wish)
  useEffect(() => { wishRef.current = wish }, [wish])

  // Signed-in customers keep the list on their account; guests keep it on the device.
  // On login, merge whatever the guest picked into the account instead of discarding it.
  useEffect(() => {
    if (!token) return
    let alive = true
    const guestWish = wishRef.current
    api.wishlist(token)
      .then(async res => {
        if (!alive) return
        const toAdd = guestWish.filter(slug => !res.slugs.includes(slug))
        await Promise.all(toAdd.map(slug => api.toggleWishlist(token, slug).catch(() => {})))
        if (alive) setWish([...new Set([...res.slugs, ...guestWish])])
      })
      .catch(() => { /* keep the local list */ })
    return () => { alive = false }
  }, [token, setWish])

  const toggleWish = (slug: string) => {
    setWish(w => (w.includes(slug) ? w.filter(x => x !== slug) : [...w, slug]))
    if (token) {
      api.toggleWishlist(token, slug)
        .then(res => setWish(res.slugs))
        .catch(() => { /* local toggle already applied */ })
    }
  }

  return <WishlistContext value={{ wish, toggleWish }}>{children}</WishlistContext>
}

export function useWishlist() {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider')
  return ctx
}
