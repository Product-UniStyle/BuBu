import { useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductCard, { Stars } from '../components/ProductCard'
import { useToast } from '../components/Toast'
import { useShopActions } from '../components/useShopActions'
import { useLanguage } from '../context/LanguageContext'
import { IMGS, P, byId, packsFor, unit, type Product } from '../data/products'
import { aed } from '../lib/pricing'
import NotFoundPage from './NotFoundPage'

const MASCOT_IMG: Record<string, string> = {
  dino: 'm-dino.jpg', lion: 'm-lion.jpg', star: 'm-star.jpg',
  animal: 'm-elephant.jpg', letters: 'm-giraffe.jpg', lunchbox: 'm-bear.jpg',
}
const TABS = [['desc', 'Description'], ['nut', 'Nutrition'], ['ing', 'Ingredients & allergens'], ['del', 'Delivery']]
const CRACKER_NUTRITION = [['Energy', '92 kcal'], ['Fat', '2.6 g'], ['Carbohydrate', '14.8 g'], ['of which sugars', '1.1 g'], ['Fibre', '1.9 g'], ['Protein', '2.4 g'], ['Salt', '0.18 g']]
const FRUIT_NUTRITION = [['Energy', '68 kcal'], ['Fat', '0.1 g'], ['Carbohydrate', '16.2 g'], ['of which sugars', '11.4 g (from fruit)'], ['Fibre', '1.4 g'], ['Protein', '0.3 g'], ['Salt', '0.01 g']]

export default function ProductPage() {
  const product = byId(useParams().id ?? '')
  if (!product) return <NotFoundPage />
  // key resets pack, quantity, image and tab when the product changes
  return <ProductView key={product.id} product={product} />
}

function ProductView({ product: p }: { product: Product }) {
  const { lang, t, productName } = useLanguage()
  const { wish, add, save } = useShopActions()
  const toast = useToast()
  const navigate = useNavigate()
  const [pack, setPack] = useState('1')
  const [qty, setQty] = useState(1)
  const [img, setImg] = useState(0)
  const [tab, setTab] = useState('desc')

  const images = [p.img, 'range.jpg', MASCOT_IMG[p.id]]
  const nutrition = p.cat === 'baked-crackers' ? CRACKER_NUTRITION : FRUIT_NUTRITION
  const related = P.filter(x => x.id !== p.id)
    .sort((a, b) => Number(b.cat === p.cat) - Number(a.cat === p.cat))
    .slice(0, 4)

  const share = () => {
    const url = location.href
    const copy = navigator.clipboard?.writeText(url)
    if (!copy) return toast(url)
    copy.then(() => toast('Link copied'), () => toast(url))
  }

  return (
    <>
      <div className="wrap page-title" style={{ paddingBottom: 0 }}>
        <div className="crumbs">
          <Link to="/">Home</Link> › <Link to="/shop">Shop</Link> › <Link to={`/shop?cat=${p.cat}`}>{p.catName}</Link> › {p.name}
        </div>
      </div>
      <div className="wrap pdp">
        <div className="gallery">
          <div className="thumbs">
            {images.map((name, i) => (
              <button key={name} className={i === img ? 'on' : undefined} onClick={() => setImg(i)} aria-label={`Image ${i + 1}`}>
                <img src={IMGS[name]} alt="" />
              </button>
            ))}
          </div>
          <div className="mainpic" style={{ '--pc': p.color } as CSSProperties}><img src={IMGS[images[img]]} alt={p.name} /></div>
        </div>
        <div className="info">
          <span className="kind hint" style={{ fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase' }}>{p.catName}</span>
          <h1>{productName(p)}</h1>
          {lang === 'en' && <div className="ar">{p.ar}</div>}
          <div style={{ marginTop: 8 }}><Stars product={p} /></div>
          <div className="price">{aed(unit(p, pack))} {p.was && pack === '1' && <s>{aed(p.was)}</s>}</div>
          <div className="vat">Inclusive of 5% VAT</div>
          <div className="badges">{p.tags.map(x => <span key={x}>{x}</span>)}</div>
          <div className="opt">
            <h4>Pack size</h4>
            <div className="packs">
              {packsFor(p).map(k => (
                <button key={k.k} className={k.k === pack ? 'on' : undefined} onClick={() => setPack(k.k)} aria-pressed={k.k === pack}>
                  {k.l}<small>{k.s} · {aed(unit(p, k.k))}</small>
                </button>
              ))}
            </div>
          </div>
          <div className="opt">
            <h4>Quantity</h4>
            <div className="qty">
              <button onClick={() => setQty(n => Math.max(1, n - 1))} aria-label="Fewer">−</button>
              <span>{qty}</span>
              <button onClick={() => setQty(n => n + 1)} aria-label="More">+</button>
            </div>
          </div>
          <div className="buy">
            <button className="btn primary" onClick={() => add(p.id, pack, qty)}>{t('addbag')}</button>
            <button className="btn green" onClick={() => { add(p.id, pack, qty); navigate('/checkout') }}>{t('buynow')}</button>
          </div>
          <div className="minor">
            <button onClick={() => save(p.id)}>{wish.includes(p.id) ? '♥ Saved' : '♡ Save to wishlist'}</button>
            <button onClick={share}>↗ Copy link</button>
          </div>
          <div className="tabs">
            <div className="tl" role="tablist">
              {TABS.map(([key, label]) => (
                <button key={key} role="tab" className={tab === key ? 'on' : undefined} onClick={() => setTab(key)} aria-selected={tab === key}>{label}</button>
              ))}
            </div>
            <div className="tp" role="tabpanel">
              {tab === 'desc' && (
                <>
                  <p>{p.desc}</p>
                  <p><b>Flavour:</b> {p.flavour} · <b>Age:</b> {p.cat === 'baked-crackers' ? '3 years +' : '1 year +'} · <b>Shelf life:</b> 9 months</p>
                </>
              )}
              {tab === 'nut' && (
                <>
                  <p className="hint">Per 25 g serving (placeholder values)</p>
                  <table><tbody>{nutrition.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}</tbody></table>
                </>
              )}
              {tab === 'ing' && (
                <>
                  <p><b>Ingredients:</b> {p.ing}</p>
                  <p><b>Allergens:</b> {p.allergen}</p>
                </>
              )}
              {tab === 'del' && <p>Same-day delivery in Dubai for orders placed before 2 PM. Next-day across the UAE. Free delivery on orders over AED 75.</p>}
            </div>
          </div>
        </div>
      </div>
      <section className="band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head"><h2>You might also like</h2></div>
          <div className="grid">{related.map(x => <ProductCard key={x.id} product={x} />)}</div>
        </div>
      </section>
    </>
  )
}
