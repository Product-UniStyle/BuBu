/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, mapProduct, type ApiCategory, type Product } from '../lib/api'

type ProductsValue = {
  products: Product[]
  /** Categories to show customers: switched on in admin and with at least one snack for sale. */
  categories: ApiCategory[]
  loading: boolean
  error: string | null
  reload: () => void
}

const ProductsContext = createContext<ProductsValue | null>(null)

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [allCategories, setAllCategories] = useState<ApiCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    // Snacks still show if the category list fails; they just use names made from the key.
    const categoriesLoad = api.categories().catch(() => [] as ApiCategory[])
    Promise.all([api.products(), categoriesLoad])
      .then(([list, cats]) => {
        if (!alive) return
        const byKey = new Map(cats.map(c => [c.key, c]))
        setAllCategories(cats)
        setProducts(list.map(p => mapProduct(p, byKey)))
      })
      .catch(err => { if (alive) setError(err instanceof Error ? err.message : 'Could not load snacks') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [tick])

  const reload = useCallback(() => {
    setLoading(true)
    setError(null)
    setTick(t => t + 1)
  }, [])
  const categories = useMemo(() => {
    const inUse = new Set(products.map(p => p.cat))
    return allCategories.filter(c => inUse.has(c.key))
  }, [allCategories, products])
  const value = useMemo(() => ({ products, categories, loading, error, reload }), [products, categories, loading, error, reload])
  return <ProductsContext value={value}>{children}</ProductsContext>
}

export function useProducts() {
  const ctx = useContext(ProductsContext)
  if (!ctx) throw new Error('useProducts must be used inside ProductsProvider')
  return ctx
}
