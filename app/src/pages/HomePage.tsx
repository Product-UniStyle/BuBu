import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import CloudEdge from '../components/CloudEdge'
import ProductCard from '../components/ProductCard'
import { useLanguage } from '../context/LanguageContext'
import { useProducts } from '../context/ProductsContext'
import { CREW, IMGS, tileColor, tileImage } from '../data/products'
import { aed } from '../lib/pricing'

const REASONS = [
  {
    t: 'Healthy, from the first bite',
    p: 'Fruit bites start with real fruit purée, not syrup. You get the fibre and vitamins of fruit in a shape kids actually want to eat.',
    tags: ['Real fruit', 'Natural fibre', 'Vitamin C'],
    img: 'm-dino.jpg',
    c: 'var(--smile)',
  },
  {
    t: 'Certified organic ingredients',
    p: 'Organic mangoes, berries and dates, plus organic whole wheat and oats. Grown without synthetic pesticides.',
    tags: ['Organic fruit', 'Organic grains', 'Non-GMO'],
    img: 'm-giraffe.jpg',
    c: 'var(--leaf)',
  },
  {
    t: 'No added sugar, ever',
    p: 'Our fruit snacks are sweetened only by the fruit itself. No refined sugar, no glucose syrup, no sweeteners.',
    tags: ['0 g added sugar', 'No sweeteners'],
    img: 'm-lion.jpg',
    c: 'var(--berry)',
  },
  {
    t: 'Made for a balanced diet',
    p: 'Each pack is a kid-sized portion of 70 to 90 kcal. Crackers bring whole grains for steady energy, fruit bites cover a fruit serving.',
    tags: ['Portion controlled', 'Whole grain', 'Steady energy'],
    img: 'm-elephant.jpg',
    c: 'var(--lilac)',
  },
  {
    t: 'Clean, simple labels',
    p: 'Five ingredients or fewer in most packs, all ones you can read. No artificial colours, flavours or preservatives.',
    tags: ['No artificial colours', 'No preservatives'],
    img: 'm-star.jpg',
    c: 'var(--sky)',
  },
  {
    t: 'Safe for school and every family',
    p: 'Nut free for school lunchboxes, halal certified, and clearly labelled for allergens in English and Arabic.',
    tags: ['Nut free', 'Halal', 'Bilingual labels'],
    img: 'm-bear.jpg',
    c: 'var(--sun)',
  },
]

// The hero text stays put; only this pouch trio swaps, on a timer.
const HERO_SETS = [
  [IMGS['dino.jpg'], IMGS['lion.jpg'], IMGS['animal.jpg']],
  [IMGS['star.jpg'], IMGS['letters.jpg'], IMGS['lunchbox.jpg']],
]

export default function HomePage() {
  const { lang, t, categoryName } = useLanguage()
  const { products, categories, loading, error, reload } = useProducts()
  const lunchbox = products.find(p => p.slug === 'lunchbox')
  const [heroSet, setHeroSet] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setHeroSet(n => (n + 1) % HERO_SETS.length), 5000)
    return () => clearInterval(id)
  }, [])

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
          <div className="hero-art" aria-hidden="true" key={heroSet}>
            {HERO_SETS[heroSet].map(src => <img key={src} src={src} alt="" />)}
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
            {categories.map((c, i) => (
              <Link key={c.key} className="cat" to={`/shop?cat=${encodeURIComponent(c.key)}`} style={{ background: tileColor(c.color, i) }}>
                <h3>{categoryName(c)}</h3>
                <span>{(lang === 'ar' && c.subtitle.ar) || c.subtitle.en}</span>
                <img src={tileImage(c.image, c.key, i)} alt="" />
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

      <section className="whyb">
        <div className="wrap">
          <span className="eyebrow">The BUBU promise</span>
          <h2>Why are parents buying <em>BUBU?</em></h2>
          <p className="intro">
            Because a snack should do more than stop the “I’m hungry!” It should be part of a healthy, balanced day.
            Every BUBU pouch is made with organic fruit and whole grains, no added sugar, and nothing artificial, in a
            portion sized for little tummies.
          </p>
          <div className="stats">
            <div className="stat"><b>0 g</b><span>added sugar in fruit snacks</span></div>
            <div className="stat"><b>100%</b><span>organic fruit</span></div>
            <div className="stat"><b>0</b><span>artificial colours, flavours or preservatives</span></div>
            <div className="stat"><b>70–90</b><span>kcal per kid-sized pack</span></div>
          </div>
          <div className="reasons">
            {REASONS.map((r, n) => (
              <article className="reason" key={r.t} style={{ '--rc': r.c } as CSSProperties}>
                <div className="band-top">
                  <span className="num">{String(n + 1).padStart(2, '0')}</span>
                  <img src={IMGS[r.img]} alt="" />
                </div>
                <h3>{r.t}</h3>
                <p>{r.p}</p>
                <ul>{r.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
              </article>
            ))}
          </div>
          <div className="cta">
            <Link className="btn sun" to="/shop">Shop healthy snacks</Link>
            <Link className="btn outline-w" to="/about">Read why BUBU matters</Link>
          </div>
        </div>
      </section>

      <section className="band">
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
