import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import CloudEdge from '../components/CloudEdge'
import ProductCard from '../components/ProductCard'
import { useLanguage } from '../context/LanguageContext'
import { useProducts } from '../context/ProductsContext'
import { CATS, CREW, IMGS } from '../data/products'
import { aed } from '../lib/pricing'

export default function HomePage() {
  const { t } = useLanguage()
  const { products, loading, error, reload } = useProducts()
  const lunchbox = products.find(p => p.slug === 'lunchbox')

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>{t('h1a')}<br />{t('h1b')} <em>{t('h1c')}</em> {t('h1d')}</h1>
            <p className="lead">{t('lead')}</p>
            <div className="ctas">
              <Link className="btn primary" to="/shop">{t('shopnow')}</Link>
              <Link className="btn ghost" to="/lunchbox">{t('buildbox')}</Link>
            </div>
            <div className="facts">
              <span className="chip">Nut free</span>
              <span className="chip">Halal</span>
              <span className="chip">Free UAE delivery over AED 75</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <img src={IMGS['dino.jpg']} alt="" />
            <img src={IMGS['lion.jpg']} alt="" />
            <img src={IMGS['animal.jpg']} alt="" />
          </div>
        </div>
        <CloudEdge />
      </section>

      <section className="band">
        <div className="wrap">
          <div className="sec-head">
            <div><h2>{t('bytype')}</h2></div>
            <Link className="link" to="/shop">{t('viewall')} →</Link>
          </div>
          <div className="cats">
            {CATS.map(c => (
              <Link key={c.k} className="cat" to={`/shop?cat=${c.k}`} style={{ background: c.c }}>
                <h3>{c.n}</h3>
                <span>{c.sub}</span>
                <img src={IMGS[c.img]} alt="" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head">
            <div><h2>{t('best')}</h2><p>{t('bestp')}</p></div>
            <Link className="link" to="/shop">{t('viewall')} →</Link>
          </div>
          {loading && <p className="hint">Loading snacks…</p>}
          {error && (
            <div className="panel">
              <b>We could not load the snacks.</b>
              <p className="hint">{error}</p>
              <button className="btn ghost" onClick={reload}>Try again</button>
            </div>
          )}
          {!loading && !error && (
            <div className="grid">
              {products.filter(p => p.best).map(p => <ProductCard key={p.slug} product={p} />)}
            </div>
          )}
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="promo">
            <div className="txt">
              <h2>The 5-Day Lunchbox Multipack</h2>
              <p>One snack for every school day. Pack it on Sunday night and forget about it until Friday.</p>
              <div className="days">{['MON', 'TUE', 'WED', 'THU', 'FRI'].map(d => <span key={d}>{d}</span>)}</div>
              <Link className="btn primary" to="/product/lunchbox">
                Shop the multipack{lunchbox ? ` · ${aed(lunchbox.price)}` : ''}
              </Link>
            </div>
            <img src={IMGS['lunchbox.jpg']} alt="BUBU 5-Day Lunchbox Multipack box" />
          </div>
        </div>
      </section>

      <section className="band crew">
        <div className="wrap">
          <div className="sec-head"><div><h2>{t('crew')}</h2><p>{t('crewp')}</p></div></div>
          <div className="mascots">
            {CREW.map(m => (
              <div key={m.n} className="mascot" style={{ '--mc': m.c } as CSSProperties}>
                <img src={IMGS[m.img]} alt={`${m.n} the BUBU mascot`} />
                <b>{m.n}</b>
                <span>{m.s}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="sec-head"><div><h2>Why parents pick BUBU</h2></div></div>
          <div className="why">
            <div><i>🥭</i><h3>Real fruit first</h3><p>Fruit bites start with fruit purée, not syrup.</p></div>
            <div><i>🌾</i><h3>Baked, not fried</h3><p>Crackers made with whole wheat and oats.</p></div>
            <div><i>🎒</i><h3>School-safe</h3><p>Nut free and portioned for small lunchboxes.</p></div>
            <div><i>🇦🇪</i><h3>Bilingual packs</h3><p>English and Arabic on every pouch.</p></div>
          </div>
        </div>
      </section>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head">
            <div><h2>All snacks</h2><p>The full BUBU range, {products.length || 6} snacks and growing.</p></div>
            <Link className="link" to="/shop">Open shop →</Link>
          </div>
          {!loading && !error && (
            <div className="grid">
              {products.filter(p => !p.best).map(p => <ProductCard key={p.slug} product={p} />)}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
