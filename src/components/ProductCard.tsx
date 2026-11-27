import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import { IMGS, type Product } from '../data/products'
import { aed } from '../lib/pricing'
import { useShopActions } from './useShopActions'

export function Stars({ product }: { product: Product }) {
  return (
    <span className="stars" aria-label={`Rated ${product.rating} out of 5`}>
      ★★★★★<small>{product.rating} ({product.reviews})</small>
    </span>
  )
}

export default function ProductCard({ product: p }: { product: Product }) {
  const { lang, t, productName } = useLanguage()
  const { wish, add, save } = useShopActions()
  const on = wish.includes(p.id)

  return (
    <article className="card">
      <Link className="pic" to={`/product/${p.id}`} style={{ '--pc': p.color } as CSSProperties}>
        <img loading="lazy" src={IMGS[p.img]} alt={`${p.name} pouch`} />
      </Link>
      {p.was && <span className="tag">Save {Math.round((1 - p.price / p.was) * 100)}%</span>}
      <button className={on ? 'heart on' : 'heart'} onClick={() => save(p.id)} aria-label={`${on ? 'Remove from' : 'Save to'} wishlist`} aria-pressed={on}>
        <svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
      </button>
      <div className="meta">
        <span className="kind">{p.catName}</span>
        <h3><Link to={`/product/${p.id}`}>{productName(p)}</Link></h3>
        {lang === 'en' && <span className="ar">{p.ar}</span>}
        <Stars product={p} />
      </div>
      <div className="row">
        <span className="price">{aed(p.price)}{p.was && <s>{aed(p.was)}</s>}</span>
        <button className="add" onClick={() => add(p.id)}>+ {t('add')}</button>
      </div>
    </article>
  )
}
