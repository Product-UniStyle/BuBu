import { useCallback, useEffect, useState } from 'react'
import { api, fils, type Order } from '../../lib/api'
import { aed } from '../../lib/pricing'
import { useAdmin } from './AdminContext'

const NEXT: Record<string, string[]> = {
  placed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
}

const STATUSES = ['', 'placed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded']

export default function OrdersTab() {
  const { token, staff } = useAdmin()
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const [tick, setTick] = useState(0)
  const refresh = useCallback(() => setTick(t => t + 1), [])

  useEffect(() => {
    if (!token) return
    let alive = true
    api.adminOrders(token, status || undefined)
      .then(data => { if (alive) { setOrders(data); setError('') } })
      .catch(err => { if (alive) setError(err instanceof Error ? err.message : 'Could not load orders') })
    return () => { alive = false }
  }, [token, status, tick])

  const move = async (order: Order, next: string) => {
    if (!token) return
    if (!window.confirm(`Move ${order.orderNo} to ${next}?`)) return
    setBusyId(order.id)
    setError('')
    try {
      await api.adminSetOrderStatus(token, order.id, next)
      refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the status')
    } finally {
      setBusyId('')
    }
  }

  return (
    <section>
      <div className="admin-bar">
        <div>
          <h2 style={{ fontSize: 24 }}>Orders</h2>
          <p className="hint" style={{ margin: 0 }}>Latest 200 orders. Cancelling returns stock once.</p>
        </div>
        <label className="hint">
          Status{' '}
          <select value={status} onChange={e => setStatus(e.target.value)}>
            {STATUSES.map(s => <option key={s || 'all'} value={s}>{s || 'All'}</option>)}
          </select>
        </label>
      </div>

      {error && <div className="err" role="alert">{error}</div>}
      {!orders && <p className="hint">Loading orders…</p>}
      {orders && (
        <div className="admin-scroll">
          <table className="admin-table">
            <thead>
              <tr><th>Order</th><th>Placed</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Move to</th></tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id}>
                  <td><b>{o.orderNo}</b></td>
                  <td className="admin-note">{new Date(o.createdAt).toLocaleString()}</td>
                  <td>{o.email}<div className="admin-note">{o.address.area}, {o.address.emirate}</div></td>
                  <td className="num">{o.items.reduce((n, i) => n + i.qty, 0)}</td>
                  <td className="num">{aed(fils(o.totalFils))}</td>
                  <td><span className={o.status === 'cancelled' ? 'admin-pill warn' : 'admin-pill'}>{o.status}</span></td>
                  <td>
                    <div className="admin-actions">
                      {(NEXT[o.status] ?? [])
                        .filter(next => next !== 'refunded' || staff?.role === 'admin')
                        .map(next => (
                          <button
                            key={next}
                            className="btn ghost"
                            style={{ padding: '5px 10px', fontSize: 13 }}
                            disabled={busyId === o.id}
                            onClick={() => move(o, next)}
                          >{next}</button>
                        ))}
                      {!(NEXT[o.status] ?? []).length && <span className="admin-note">Final</span>}
                    </div>
                  </td>
                </tr>
              ))}
              {!orders.length && <tr><td colSpan={7} className="hint">No orders with that status.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
