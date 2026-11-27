import { Link } from 'react-router-dom'
import OrderSummary from '../components/OrderSummary'
import { useCart } from '../context/CartContext'
import { useLanguage } from '../context/LanguageContext'
import { IMGS, byId, packsFor, unit } from '../data/products'
import { aed } from '../lib/pricing'

export default function CartPage() {
  const { cart, totals, changeQty, removeLine } = useCart()
  const { productName } = useLanguage()

  if (!cart.length) {
    return (
      <>
        <div className="wrap page-title"><h1>Your bag</h1></div>
        <div className="wrap" style={{ paddingBottom: 60 }}>
          <div className="empty">
            <img src={IMGS['m-dino.jpg']} alt="" />
            <h3>Your bag is empty</h3>
            <p className="hint">Dino is hungry. Let's find something tasty.</p>
            <Link className="btn primary" to="/shop">Shop snacks</Link>
          </div>
        </div>
      </>
    )
  }

  const paid = totals.sub - totals.disc
  const left = Math.max(0, 75 - paid)

  return (
    <>
      <div className="wrap page-title">
        <h1>Your bag</h1>
        <div className="steps"><span className="on">1 Bag</span><i>›</i><span>2 Address</span><i>›</i><span>3 Payment</span></div>
      </div>
      <div className="wrap cartgrid">
        <div className="lines">
          <div className="panel" style={{ padding: '16px 20px' }}>
            {left > 0 ? <b>Add {aed(left)} more for free delivery</b> : <b className="ok">You have free delivery!</b>}
            <div className="bar"><i style={{ width: `${Math.min(100, (paid / 75) * 100)}%` }} /></div>
          </div>
          {cart.map((line, i) => {
            const p = byId(line.id)!
            const pack = packsFor(p).find(x => x.k === line.pack) ?? packsFor(p)[0]
            return (
              <div className="line" key={`${line.id}-${line.pack}`}>
                <img src={IMGS[p.img]} alt={p.name} />
                <div style={{ minWidth: 0 }}>
                  <h3><Link to={`/product/${p.id}`} style={{ textDecoration: 'none' }}>{productName(p)}</Link></h3>
                  <div className="sub">{pack.l} · {pack.s}</div>
                  <button className="rm" onClick={() => removeLine(i)}>Remove</button>
                </div>
                <div className="end">
                  <span className="price" style={{ fontSize: 18 }}>{aed(unit(p, line.pack) * line.q)}</span>
                  <div className="qty">
                    <button onClick={() => changeQty(i, -1)} aria-label="Fewer">−</button>
                    <span>{line.q}</span>
                    <button onClick={() => changeQty(i, 1)} aria-label="More">+</button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <OrderSummary showCheckout />
      </div>
    </>
  )
}
