import { Link } from 'react-router-dom'
import CloudEdge from '../components/CloudEdge'
import ProductCard from '../components/ProductCard'
import { useShopActions } from '../components/useShopActions'
import { IMGS, P } from '../data/products'

const DAYS = ['MON · Dino', 'TUE · Lions', 'WED · Stars', 'THU · Animals', 'FRI · Letters']

export default function LunchboxPage() {
  const { add } = useShopActions()

  return (
    <>
      <section className="hero" style={{ background: 'var(--sky)' }}>
        <div className="wrap">
          <div>
            <h1 style={{ color: '#fff' }}>Lunchbox sorted for <em style={{ color: 'var(--sun)' }}>the whole week</em></h1>
            <p className="lead" style={{ color: '#eafaff' }}>Five different BUBU snacks, one for each school day. Every pack is nut free and sized for small hands.</p>
            <div className="days">{DAYS.map(d => <span key={d}>{d}</span>)}</div>
            <div className="ctas">
              <button className="btn primary" onClick={() => add('lunchbox')}>Add multipack · AED 39</button>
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
          <div className="grid">{P.filter(p => p.id !== 'lunchbox').map(p => <ProductCard key={p.id} product={p} />)}</div>
        </div>
      </section>
    </>
  )
}
