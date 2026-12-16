import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import ShopPager from '../components/ShopPager'
import { useLanguage } from '../context/LanguageContext'
import { useProducts } from '../context/ProductsContext'
import { IMGS } from '../data/products'
import type { Product } from '../lib/api'

const DIETS = ['No added sugar', 'Vegan', 'Baked not fried', 'Whole grain', 'Real fruit']
const MAX = 60
// Snacks per shop page.
const PER_PAGE = 24
// Snack type shows this many categories, then a "+ N more" button for the rest.
const CATS_SHOWN = 5
const SORTERS: Record<string, (a: Product, b: Product) => number> = {
  pop: (a, b) => Number(b.best) - Number(a.best),
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
}

// Filters and the page live in the URL (?cat=&diet=&q=&max=&sort=&page=), so links and Back work.
export default function ShopPage() {
  const { t, categoryName } = useLanguage()
  const { products, categories, loading, error, reload } = useProducts()
  const catLabel = (key: string) => {
    const c = categories.find(x => x.key === key)
    return c ? categoryName(c) : key
  }
  const [params, setParams] = useSearchParams()
  const [open, setOpen] = useState(false)
  const [allCats, setAllCats] = useState(false)
  const resultsRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const [firstRowSize, setFirstRowSize] = useState(1)

  const cats = params.getAll('cat').filter(c => categories.some(x => x.key === c))
  const diets = params.getAll('diet')
  const ages = params.getAll('age')
  const q = params.get('q') ?? ''
  const max = Number(params.get('max')) || MAX
  const sort = SORTERS[params.get('sort') ?? ''] ? params.get('sort')! : 'pop'

  // Any filter or sort change starts again from page 1.
  const update = (change: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(params)
    change(next)
    next.delete('page')
    setParams(next, { replace: true })
  }
  const toggle = (key: string, value: string) =>
    update(p => (p.has(key, value) ? p.delete(key, value) : p.append(key, value)))
  const clear = () => update(p => ['cat', 'diet', 'age', 'q', 'max'].forEach(k => p.delete(k)))

  const ageOptions = [...new Set(products.map(p => p.ageYears))].sort((a, b) => a - b)

  const list = products.filter(
    p =>
      (!cats.length || cats.includes(p.cat)) &&
      diets.every(d => p.tags.includes(d)) &&
      (!ages.length || ages.includes(String(p.ageYears))) &&
      p.price <= max &&
      (!q || [p.name, p.ar, p.flavour, p.catName, p.catNameAr, p.mascot].join(' ').toLowerCase().includes(q.toLowerCase())),
  ).sort(SORTERS[sort])

  // A page past the end (say, after a filter shrinks the list) shows the last page.
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE))
  const page = Math.min(Math.max(1, Math.floor(Number(params.get('page'))) || 1), pages)
  const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const showProducts = !loading && !error && shown.length > 0

  useLayoutEffect(() => {
    const grid = gridRef.current
    if (!showProducts || !grid) return

    const observer = new ResizeObserver(() => {
      setFirstRowSize(getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length)
    })
    observer.observe(grid)
    return () => observer.disconnect()
  }, [showProducts])

  const from = list.length ? (page - 1) * PER_PAGE + 1 : 0
  // Each page is its own history entry, so Back returns to the page before.
  const goToPage = (n: number) => {
    const next = new URLSearchParams(params)
    if (n > 1) next.set('page', String(n))
    else next.delete('page')
    setParams(next)
    const top = resultsRef.current?.getBoundingClientRect().top ?? 0
    if (top < 0) resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const pills = [
    ...cats.map(c => ({ label: catLabel(c), remove: () => toggle('cat', c) })),
    ...diets.map(d => ({ label: d, remove: () => toggle('diet', d) })),
    ...ages.map(a => ({ label: `${a} year${a === '1' ? '' : 's'} +`, remove: () => toggle('age', a) })),
    ...(q ? [{ label: `“${q}”`, remove: () => update(p => p.delete('q')) }] : []),
    ...(max < MAX ? [{ label: `Up to AED ${max}`, remove: () => update(p => p.delete('max')) }] : []),
  ]
  // A ticked category stays in view even when it is past the first five.
  const shownCats = allCats ? categories : categories.filter((c, i) => i < CATS_SHOWN || cats.includes(c.key))
  const hiddenCats = categories.length - shownCats.length
  const title = cats.length === 1 ? catLabel(cats[0]) : q ? 'Search results' : t('all_snacks')

  return (
    <>
      <div className="wrap page-title">
        <div className="crumbs"><Link to="/">Home</Link> › Shop</div>
        <h1>{title}</h1>
      </div>
      <div className="wrap shop">
        <aside className={open ? 'filters open' : 'filters'} aria-label="Filters">
          <div>
            <h4>Snack type</h4>
            {shownCats.map(c => (
              <label key={c.key}>
                <input type="checkbox" checked={cats.includes(c.key)} onChange={() => toggle('cat', c.key)} /> {categoryName(c)}
                <span className="n">{products.filter(p => p.cat === c.key).length}</span>
              </label>
            ))}
            {categories.length > CATS_SHOWN && (hiddenCats > 0 || allCats) && (
              <button type="button" className="more" aria-expanded={allCats} onClick={() => setAllCats(v => !v)}>
                {allCats ? 'Show less' : `+ ${hiddenCats} more`}
              </button>
            )}
          </div>
          <div>
            <h4>Good to know</h4>
            {DIETS.map(d => (
              <label key={d}>
                <input type="checkbox" checked={diets.includes(d)} onChange={() => toggle('diet', d)} /> {d}
                <span className="n">{products.filter(p => p.tags.includes(d)).length}</span>
              </label>
            ))}
          </div>
          <div>
            <h4>Price per pouch</h4>
            <input type="range" min="8" max={MAX} step="1" value={max} aria-label="Maximum price" onChange={e => update(p => p.set('max', e.target.value))} />
            <div className="hint">Up to <b>AED {max}</b></div>
          </div>
          <div>
            <h4>Age</h4>
            {ageOptions.map(a => (
              <label key={a}>
                <input type="checkbox" checked={ages.includes(String(a))} onChange={() => toggle('age', String(a))} /> {a} year{a === 1 ? '' : 's'} +
                <span className="n">{products.filter(p => p.ageYears === a).length}</span>
              </label>
            ))}
          </div>
          <button className="btn ghost" onClick={clear}>Clear filters</button>
        </aside>
        <div ref={resultsRef} className="shop-results" style={{ minWidth: 0 }}>
          <div className="toolbar">
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="btn ghost fbtn" style={{ padding: '8px 16px', fontSize: 15 }} onClick={() => setOpen(o => !o)} aria-expanded={open}>Filters</button>
              <span className="hint">
                {pages > 1 ? <>Showing <b>{from}–{from + shown.length - 1}</b> of {list.length}</> : <><b>{list.length}</b> of {products.length}</>} snacks
              </span>
              <div className="pills">{pills.map(p => <button key={p.label} className="pill" onClick={p.remove}>{p.label} ✕</button>)}</div>
            </div>
            <label className="hint">
              Sort{' '}
              <select value={sort} aria-label="Sort products" onChange={e => update(p => p.set('sort', e.target.value))}>
                <option value="pop">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
            </label>
          </div>
          {loading && <p className="hint">Loading snacks…</p>}
          {error && (
            <div className="panel">
              <b>We could not load the snacks.</b>
              <p className="hint">{error}</p>
              <button className="btn ghost" onClick={reload}>Try again</button>
            </div>
          )}
          {showProducts && (
            <>
              <div ref={gridRef} className="grid">
                {shown.map((p, index) => (
                  <ProductCard
                    key={p.slug}
                    product={p}
                    loading={index < firstRowSize ? 'eager' : 'lazy'}
                    fetchPriority={index === 0 ? 'high' : undefined}
                  />
                ))}
              </div>
              <ShopPager page={page} pages={pages} onPage={goToPage} />
            </>
          )}
          {!loading && !error && list.length === 0 && (
            <div className="empty">
              <img src={IMGS['m-elephant.jpg']} alt="" />
              <h3>No snacks match that</h3>
              <p className="hint">Try removing a filter or searching for “mango”, “lion” or “crackers”.</p>
              <button className="btn green" onClick={clear}>Clear filters</button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
