import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import OrderSummary from '../components/OrderSummary'
import { useAuth } from '../context/AuthContext'
import { useCart, type Address } from '../context/CartContext'
import { aed } from '../lib/pricing'
import CartPage from './CartPage'

const EMIRATES = ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Ras Al Khaimah', 'Fujairah', 'Umm Al Quwain']
const PAYMENTS = [
  ['card', 'Credit or debit card', 'Visa, Mastercard. Secure card page opens next (mock).'],
  ['apple', 'Apple Pay', 'Pay with Face ID on iPhone (mock).'],
  ['cod', 'Cash on delivery', 'AED 5 COD fee may apply.'],
]

export default function CheckoutPage() {
  const { cart, totals, address, setAddress, placeOrder } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(2)

  if (!cart.length) return <CartPage />

  const saveAddress = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const field = (name: string) => String(data.get(name) ?? '').trim()
    setAddress({
      name: field('name'), phone: field('phone'), emirate: field('emirate'),
      area: field('area'), street: field('street'), notes: field('notes'),
    })
    setStep(3)
    window.scrollTo(0, 0)
  }
  const pay = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    placeOrder()
    navigate('/confirm')
  }
  const a: Partial<Address> = address ?? {}

  return (
    <>
      <div className="wrap page-title">
        <div className="crumbs"><Link to="/cart">Bag</Link> › Checkout</div>
        <h1>Checkout</h1>
        <div className="steps">
          <span>1 Bag</span><i>›</i>
          <span className={step === 2 ? 'on' : undefined}>2 Address</span><i>›</i>
          <span className={step === 3 ? 'on' : undefined}>3 Payment</span>
        </div>
      </div>
      <div className="wrap cartgrid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          {!user && (
            <div className="panel" style={{ padding: '16px 20px' }}>
              <b>Checking out as a guest.</b> <Link className="link" to="/account">Sign in</Link> to use saved addresses and track orders.
            </div>
          )}
          {step === 2 || !address ? (
            <form className="panel" onSubmit={saveAddress}>
              <h3>Delivery address</h3>
              <div className="form">
                <div className="field"><label htmlFor="a-name">Full name</label><input id="a-name" name="name" required defaultValue={a.name ?? (user ? `${user.first} ${user.last}`.trim() : '')} placeholder="Sara Ahmed" /></div>
                <div className="field"><label htmlFor="a-phone">Mobile number</label><input id="a-phone" name="phone" type="tel" required defaultValue={a.phone} placeholder="+971 50 123 4567" /></div>
                <div className="field">
                  <label htmlFor="a-emirate">Emirate</label>
                  <select id="a-emirate" name="emirate" defaultValue={a.emirate}>{EMIRATES.map(e => <option key={e}>{e}</option>)}</select>
                </div>
                <div className="field"><label htmlFor="a-area">Area</label><input id="a-area" name="area" required defaultValue={a.area} placeholder="Jumeirah Village Circle" /></div>
                <div className="field full"><label htmlFor="a-street">Building / villa, street</label><input id="a-street" name="street" required defaultValue={a.street} placeholder="Villa 12, Street 4" /></div>
                <div className="field full"><label htmlFor="a-notes">Delivery notes (optional)</label><textarea id="a-notes" name="notes" rows={2} defaultValue={a.notes} placeholder="Leave with security" /></div>
                <div className="full"><button className="btn green">Continue to payment</button></div>
              </div>
            </form>
          ) : (
            <>
              <div className="panel">
                <h3>Delivering to</h3>
                <p style={{ margin: 0 }}><b>{address.name}</b> · {address.phone}<br />{address.street}, {address.area}, {address.emirate}</p>
                <button className="link" style={{ border: 0, background: 'none', padding: 0, marginTop: 8, cursor: 'pointer' }} onClick={() => setStep(2)}>Change address</button>
              </div>
              <form className="panel" onSubmit={pay}>
                <h3>Payment</h3>
                <div className="paym">
                  {PAYMENTS.map(([value, label, note], i) => (
                    <label key={value}>
                      <input type="radio" name="pm" value={value} defaultChecked={i === 0} /> <span>{label}<small>{note}</small></span>
                    </label>
                  ))}
                </div>
                <button className="btn primary block" style={{ marginTop: 18 }}>Place order · {aed(totals.total)}</button>
              </form>
            </>
          )}
        </div>
        <OrderSummary />
      </div>
    </>
  )
}
