import { Link } from 'react-router-dom'
import CloudEdge from '../components/CloudEdge'
import ProductCard from '../components/ProductCard'
import { useShopActions } from '../components/useShopActions'
import { useProducts } from '../context/ProductsContext'
import { IMGS } from '../data/products'
import { aed } from '../lib/pricing'

const DAYS = ['MON · Dino', 'TUE · Lions', 'WED · Stars', 'THU · Animals', 'FRI · Letters']

export default function LunchboxPage() {
  const { add } = useShopActions()
  const { products } = useProducts()
  const lunchbox = products.find(p => p.slug === 'lunchbox')

  return (
    <>
      <section className="hero" style={{ background: 'var(--sky)' }}>
        <div className="wrap">
          <div>
            <h1 style={{ color: '#fff' }}>Lunchbox sorted for <em style={{ color: 'var(--sun)' }}>the whole week</em></h1>
            <p className="lead" style={{ color: '#eafaff' }}>Five different BUBU snacks, one for each school day. Every pack is nut free and sized for small hands.</p>
            <div className="days">{DAYS.map(d => <span key={d}>{d}</span>)}</div>
            <div className="ctas">
              <button className="btn primary" onClick={() => add('lunchbox')} disabled={!lunchbox || lunchbox.stock <= 0}>
                Add multipack{lunchbox ? ` · ${aed(lunchbox.price)}` : ''}
              </button>
              <Link className="btn ghost" to="/product/lunchbox">See details</Link>
            </div>
          </div>
          <div className="hero-art">
            <img src={IMGS['lunchbox.jpg']} alt="" style={{ width: '62%', left: '18%', top: 0, transform: 'rotate(-3deg)' }} />
          </div>
        </div>
        <CloudEdge />
      </section>
      <section className="band">
        <div className="wrap">
          <div className="sec-head"><h2>Or mix your own</h2><p>Pick any pouches for the week.</p></div>
          <div className="grid">{products.filter(p => p.slug !== 'lunchbox').map(p => <ProductCard key={p.slug} product={p} />)}</div>
        </div>
      </section>
    </>
  )
}
