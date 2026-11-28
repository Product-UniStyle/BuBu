import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { aed } from '../lib/pricing'
import { useToast } from './Toast'

export default function OrderSummary({ showCheckout = false }: { showCheckout?: boolean }) {
  const { count, totals, coupon, applyCoupon, removeCoupon, quoteError } = useCart()
  const toast = useToast()
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)
  const [code, setCode] = useState(coupon ?? '')

  const apply = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true)
    const ok = await applyCoupon(code)
    setBusy(false)
    setInvalid(!ok)
    if (ok) toast('Coupon applied')
    else if (code.trim()) toast('That code is not valid')
  }

  return (
    <aside className="summary">
      <h3>Order summary</h3>
      <div className="r"><span>Items ({count})</span><span>{aed(totals.sub)}</span></div>
      {totals.disc > 0 && <div className="r save"><span>Coupon {coupon}</span><span>−{aed(totals.disc)}</span></div>}
      <div className="r"><span>Delivery</span><span>{totals.ship ? aed(totals.ship) : 'Free'}</span></div>
      <div className="r"><span>Cash on delivery fee</span><span>{totals.cod ? aed(totals.cod) : '—'}</span></div>
      <div className="r t"><span>Total</span><span>{aed(totals.total)}</span></div>
      <div className="hint">Includes 5% VAT ({aed(totals.vat)})</div>
      {coupon ? (
        <div className="r save" style={{ alignItems: 'center' }}>
          <span>{coupon} applied</span>
          <button className="link" type="button" style={{ border: 0, background: 'none', cursor: 'pointer' }} onClick={() => { removeCoupon(); setCode('') }}>
            Remove
          </button>
        </div>
      ) : (
        <form className="coupon" onSubmit={apply}>
          <input
            name="code"
            placeholder="Coupon code"
            aria-label="Coupon code"
            value={code}
            onChange={e => { setCode(e.target.value); setInvalid(false) }}
          />
          <button disabled={busy}>{busy ? 'Checking…' : 'Apply'}</button>
        </form>
      )}
      <div className={invalid || quoteError ? 'err' : 'hint'} role="status">
        {quoteError ?? (invalid ? 'That code is not valid.' : 'Free delivery on orders over AED 75.')}
      </div>
      {showCheckout && (
        <Link className="btn primary block" to="/checkout" style={{ marginTop: 14 }}>Continue to address</Link>
      )}
    </aside>
  )
}
