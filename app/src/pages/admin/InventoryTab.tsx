import { useCallback, useEffect, useState } from 'react'
import { api, type ApiProduct, type StockLog } from '../../lib/api'
import { useAdmin } from './AdminContext'

function AdjustRow({ product, onDone }: { product: ApiProduct; onDone: () => void }) {
  const { token } = useAdmin()
  const [change, setChange] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (!token) return
    setBusy(true)
    setError('')
    try {
      await api.adminAdjustStock(token, product._id, Number(change), reason)
      setChange('')
      setReason('')
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not adjust stock')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
      <input
        type="number"
        aria-label={`Change for ${product.name.en}`}
        placeholder="±"
        value={change}
        onChange={e => setChange(e.target.value)}
        style={{ width: 70, padding: '6px 8px', border: '2px solid var(--line)', borderRadius: 8 }}
      />
      <input
        aria-label={`Reason for ${product.name.en}`}
        placeholder="Reason"
        value={reason}
        onChange={e => setReason(e.target.value)}
        style={{ width: 130, padding: '6px 8px', border: '2px solid var(--line)', borderRadius: 8 }}
      />
      <button className="btn ghost" style={{ padding: '6px 12px', fontSize: 14 }} disabled={busy || !change || reason.trim().length < 3} onClick={submit}>
        Adjust
      </button>
      {error && <span className="err">{error}</span>}
    </div>
  )
}

export default function InventoryTab() {
  const { token } = useAdmin()
  const [data, setData] = useState<{ threshold: number; products: ApiProduct[] } | null>(null)
  const [logs, setLogs] = useState<StockLog[]>([])
  const [error, setError] = useState('')

  const [tick, setTick] = useState(0)
  const refresh = useCallback(() => setTick(t => t + 1), [])

  useEffect(() => {
    if (!token) return
    let alive = true
    Promise.all([api.adminInventory(token), api.adminStockLogs(token)])
      .then(([inv, stockLogs]) => { if (alive) { setData(inv); setLogs(stockLogs); setError('') } })
      .catch(err => { if (alive) setError(err instanceof Error ? err.message : 'Could not load inventory') })
    return () => { alive = false }
  }, [token, tick])

  return (
    <section>
      <h2 style={{ fontSize: 24 }}>Inventory</h2>
      <p className="hint">Low stock means {data?.threshold ?? 20} units or fewer.</p>
      {error && <div className="err" role="alert">{error}</div>}
      {!data && <p className="hint">Loading inventory…</p>}
      {data && !data.products.length && <div className="panel">No products yet.</div>}
      {data && data.products.length > 0 && (
        <div className="admin-scroll" style={{ marginBottom: 24 }}>
          <table className="admin-table">
            <thead><tr><th>Product</th><th>Slug</th><th>Stock</th><th>Adjust</th></tr></thead>
            <tbody>
              {data.products.map(p => (
                <tr key={p._id}>
                  <td><b>{p.name.en}</b></td>
                  <td className="admin-note">{p.slug}</td>
                  <td><span className={p.stock <= (data.threshold ?? 20) ? 'admin-pill warn' : 'admin-pill off'}>{p.stock}</span></td>
                  <td><AdjustRow product={p} onDone={refresh} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 style={{ fontSize: 24, marginTop: 28 }}>Recent stock changes</h2>
      <div className="admin-scroll">
        <table className="admin-table">
          <thead><tr><th>When</th><th>Product</th><th>Change</th><th>Before</th><th>After</th><th>Reason</th></tr></thead>
          <tbody>
            {logs.map(log => {
              const name = typeof log.productId === 'string' ? log.productId : log.productId?.name?.en ?? 'Deleted product'
              return (
                <tr key={log._id}>
                  <td className="admin-note">{new Date(log.createdAt).toLocaleString()}</td>
                  <td>{name}</td>
                  <td className="num">{log.change > 0 ? `+${log.change}` : log.change}</td>
                  <td className="num">{log.previousStock}</td>
                  <td className="num">{log.newStock}</td>
                  <td>{log.reason}</td>
                </tr>
              )
            })}
            {!logs.length && <tr><td colSpan={6} className="hint">No stock changes yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  )
}
