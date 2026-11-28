import { Link, Navigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { IMGS } from '../data/products'
import { aed } from '../lib/pricing'

export default function ConfirmPage() {
  const { order } = useCart()
  if (!order) return <Navigate to="/" replace />
  const row = { display: 'flex', justifyContent: 'space-between' }

  return (
    <div className="wrap done">
      <img src={IMGS['m-bear.jpg']} alt="Bubu Bear" />
      <h1>Yay! Order placed</h1>
      <p>Order <b>#{order.no}</b> is on its way to {order.area}. We sent the receipt to your email.</p>
      <div className="panel" style={{ textAlign: 'start', margin: '20px 0' }}>
        <div style={row}><span>Total due on delivery</span><b>{aed(order.total)}</b></div>
        <div style={row}><span>Payment</span><b>Cash on delivery</b></div>
        <div style={row}><span>Estimated delivery</span><b>Tomorrow, 9 AM to 1 PM</b></div>
      </div>
      <Link className="btn primary" to="/shop">Keep shopping</Link>
    </div>
  )
}
