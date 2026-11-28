/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, mapProduct, type Product } from '../lib/api'

type ProductsValue = {
  products: Product[]
  loading: boolean
  error: string | null
  reload: () => void
}

const ProductsContext = createContext<ProductsValue | null>(null)

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    api.products()
      .then(list => { if (alive) setProducts(list.map(mapProduct)) })
      .catch(err => { if (alive) setError(err instanceof Error ? err.message : 'Could not load snacks') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [tick])

  const reload = useCallback(() => {
    setLoading(true)
    setError(null)
    setTick(t => t + 1)
  }, [])
  const value = useMemo(() => ({ products, loading, error, reload }), [products, loading, error, reload])
  return <ProductsContext value={value}>{children}</ProductsContext>
}

export function useProducts() {
  const ctx = useContext(ProductsContext)
  if (!ctx) throw new Error('useProducts must be used inside ProductsProvider')
  return ctx
}
