import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import type { Product } from '../lib/api'
import { aed } from '../lib/pricing'
import { useShopActions } from './useShopActions'

export default function ProductCard({ product: p, loading = 'lazy', fetchPriority }: {
  product: Product
  loading?: 'eager' | 'lazy'
  fetchPriority?: 'high'
}) {
  const { lang, t, productName, categoryOf } = useLanguage()
  const { wish, add, save } = useShopActions()
  const on = wish.includes(p.slug)

  return (
    <article className="card">
      <Link className="pic" to={`/product/${p.slug}`} style={{ '--pc': p.color } as CSSProperties}>
        <img loading={loading} fetchPriority={fetchPriority} src={p.img} alt={`${p.name} pouch`} />
      </Link>
      {p.was && <span className="tag">Save {Math.round((1 - p.price / p.was) * 100)}%</span>}
      <button className={on ? 'heart on' : 'heart'} onClick={() => save(p.slug)} aria-label={`${on ? 'Remove from' : 'Save to'} wishlist`} aria-pressed={on}>
        <svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
      </button>
      <div className="meta">
        <span className="kind">{categoryOf(p)}</span>
        <h3><Link to={`/product/${p.slug}`}>{productName(p)}</Link></h3>
        {lang === 'en' && <span className="ar">{p.ar}</span>}
      </div>
      <div className="row">
        <span className="price">{aed(p.price)}{p.was && <s>{aed(p.was)}</s>}</span>
        <button className="add" disabled={p.stock <= 0} onClick={() => add(p.slug)}>
          {p.stock <= 0 ? 'Sold out' : `+ ${t('add')}`}
        </button>
      </div>
    </article>
  )
}
