import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { aed } from '../lib/pricing'
import { useToast } from './Toast'

export default function OrderSummary({ showCheckout = false }: { showCheckout?: boolean }) {
  const { count, totals, coupon, applyCoupon } = useCart()
  const toast = useToast()
  const [invalid, setInvalid] = useState(false)

  const apply = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const ok = applyCoupon(String(new FormData(e.currentTarget).get('code')))
    setInvalid(!ok)
    if (ok) toast('BUBU10 applied: 10% off')
  }

  return (
    <aside className="summary">
      <h3>Order summary</h3>
      <div className="r"><span>Items ({count})</span><span>{aed(totals.sub)}</span></div>
      {totals.disc > 0 && <div className="r save"><span>Coupon BUBU10</span><span>−{aed(totals.disc)}</span></div>}
      <div className="r"><span>Delivery</span><span>{totals.ship ? aed(totals.ship) : 'Free'}</span></div>
      <div className="r t"><span>Total</span><span>{aed(totals.total)}</span></div>
      <div className="hint">Inclusive of 5% VAT</div>
      <form className="coupon" onSubmit={apply}>
        <input name="code" placeholder="Coupon code" aria-label="Coupon code" defaultValue={coupon ?? ''} />
        <button>{coupon ? 'Applied' : 'Apply'}</button>
      </form>
      <div className={invalid ? 'err' : 'hint'} role="status">
        {invalid ? 'That code is not valid. Try BUBU10.' : <>Try <b>BUBU10</b> for 10% off.</>}
      </div>
      {showCheckout && <Link className="btn primary block" to="/checkout" style={{ marginTop: 14 }}>Continue to address</Link>}
    </aside>
  )
}
