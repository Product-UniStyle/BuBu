import { useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useToast } from '../components/Toast'
import { useShopActions } from '../components/useShopActions'
import { useLanguage } from '../context/LanguageContext'
import { useProducts } from '../context/ProductsContext'
import { packFor, type Nutrition, type Product } from '../lib/api'
import { aed } from '../lib/pricing'
import NotFoundPage from './NotFoundPage'

const TABS: [string, string][] = [
  ['desc', 'Description'],
  ['nut', 'Nutrition'],
  ['ing', 'Ingredients & allergens'],
  ['st', 'Storage'],
  ['del', 'Delivery'],
]

const NUTRIENTS: [keyof Nutrition, string][] = [
  ['energy', 'Energy'],
  ['fat', 'Fat'],
  ['carbohydrate', 'Carbohydrate'],
  ['sugars', 'of which sugars'],
  ['fibre', 'Fibre'],
  ['protein', 'Protein'],
  ['salt', 'Salt'],
]

export default function ProductPage() {
  const { slug } = useParams()
  const { products, loading } = useProducts()
  const product = products.find(p => p.slug === slug)
  if (loading && !products.length) {
    return <div className="wrap page-title"><p className="hint">Loading snack…</p></div>
  }
  if (!product) return <NotFoundPage />
  return <ProductView key={product.slug} product={product} />
}

function ProductView({ product: p }: { product: Product }) {
  const { lang, t, productName, categoryOf } = useLanguage()
  const { products } = useProducts()
  const { wish, add, save } = useShopActions()
  const toast = useToast()
  const navigate = useNavigate()
  const [packKey, setPackKey] = useState(p.packs[0]?.k ?? '1')
  const [qty, setQty] = useState(1)
  const [img, setImg] = useState(0)
  const [tab, setTab] = useState('desc')

  const pack = packFor(p, packKey)
  const images = p.images.length ? p.images : [p.img]
  const soldOut = p.stock <= 0
  const nutritionRows = NUTRIENTS.filter(([key]) => p.nutrition[key])
  const related = products
    .filter(x => x.slug !== p.slug)
    .sort((a, b) => Number(b.cat === p.cat) - Number(a.cat === p.cat))
    .slice(0, 4)

  const share = () => {
    const url = location.href
    const copy = navigator.clipboard?.writeText(url)
    if (!copy) return toast(url)
    copy.then(() => toast('Link copied'), () => toast(url))
  }

  const addToBag = () => add(p.slug, packKey, qty)

  return (
    <>
      <div className="wrap page-title" style={{ paddingBottom: 0 }}>
        <div className="crumbs">
          <Link to="/">Home</Link> › <Link to="/shop">Shop</Link> › <Link to={`/shop?cat=${encodeURIComponent(p.cat)}`}>{categoryOf(p)}</Link> › {p.name}
        </div>
      </div>
      <div className="wrap pdp">
        <div className="gallery">
          <div className="thumbs">
            {images.map((src, i) => (
              <button key={src} className={i === img ? 'on' : undefined} onClick={() => setImg(i)} aria-label={`Image ${i + 1}`}>
                <img src={src} alt="" loading="lazy" />
              </button>
            ))}
          </div>
          <div className="mainpic" style={{ '--pc': p.color } as CSSProperties}>
            <img src={images[img]} alt={p.name} fetchPriority="high" />
          </div>
        </div>
        <div className="info">
          <span className="kind hint" style={{ fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase' }}>{categoryOf(p)}</span>
          <h1>{productName(p)}</h1>
          {lang === 'en' && p.ar && <div className="ar">{p.ar}</div>}
          <div className="price">
            {aed(pack.price)} {pack.was && <s>{aed(pack.was)}</s>}
          </div>
          <div className="vat">Inclusive of 5% VAT</div>
          {p.tags.length > 0 && <div className="badges">{p.tags.map(x => <span key={x}>{x}</span>)}</div>}
          <div className="tabs">
            <div className="tl" role="tablist">
              {TABS.map(([key, label]) => (
                <button key={key} role="tab" className={tab === key ? 'on' : undefined} onClick={() => setTab(key)} aria-selected={tab === key}>{label}</button>
              ))}
            </div>
            <div className="tp" role="tabpanel">
              {tab === 'desc' && (
                <>
                  <p>{(lang === 'ar' && p.descAr) || p.desc}</p>
                  <p><b>Flavour:</b> {p.flavour} · <b>Age:</b> {p.ageYears} year{p.ageYears === 1 ? '' : 's'} + · <b>Shelf life:</b> 9 months</p>
                </>
              )}
              {tab === 'nut' && (
                <>
                  <p className="hint">Per 25 g serving</p>
                  {nutritionRows.length ? (
                    <table><tbody>{nutritionRows.map(([key, label]) => <tr key={key}><td>{label}</td><td>{p.nutrition[key]}</td></tr>)}</tbody></table>
                  ) : <p className="hint">Nutrition information is coming soon.</p>}
                </>
              )}
              {tab === 'ing' && (
                <>
                  <p><b>Ingredients:</b> {(lang === 'ar' && p.ingAr) || p.ing}</p>
                  <p><b>Allergens:</b> {(lang === 'ar' && p.allergenAr) || p.allergen}</p>
                </>
              )}
              {tab === 'st' && <p>{(lang === 'ar' && p.storage.ar) || p.storage.en || 'Store in a cool, dry place.'}</p>}
              {tab === 'del' && <p>Same-day delivery in Dubai for orders placed before 2 PM. Next-day across the UAE. Free delivery on orders over AED 75. Cash on delivery adds AED 5.</p>}
            </div>
          </div>
          <div className="opts">
            <div className="opt">
              <h4>Quantity</h4>
              <div className="qty">
                <button onClick={() => setQty(n => Math.max(1, n - 1))} aria-label="Fewer">−</button>
                <span>{qty}</span>
                <button onClick={() => setQty(n => Math.min(99, n + 1))} aria-label="More">+</button>
              </div>
              {soldOut && <div className="err" style={{ marginTop: 8 }}>Sold out — back soon.</div>}
            </div>
            <div className="opt">
              <h4>Pack size</h4>
              <div className="packs">
                {p.packs.map(k => (
                  <button key={k.k} className={k.k === packKey ? 'on' : undefined} onClick={() => setPackKey(k.k)} aria-pressed={k.k === packKey}>
                    {k.l}<small>{k.s} · {aed(k.price)}</small>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="buy">
            <button className="btn primary" onClick={addToBag} disabled={soldOut}>{t('addbag')}</button>
            <button className="btn green" onClick={() => { addToBag(); navigate('/checkout') }} disabled={soldOut}>{t('buynow')}</button>
          </div>
          <div className="minor">
            <button onClick={() => save(p.slug)}>{wish.includes(p.slug) ? '♥ Saved' : '♡ Save to wishlist'}</button>
            <button onClick={share}>↗ Copy link</button>
          </div>
        </div>
      </div>
      <section className="band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head"><h2>You might also like</h2></div>
          <div className="grid">{related.map(x => <ProductCard key={x.slug} product={x} />)}</div>
        </div>
      </section>
    </>
  )
}
