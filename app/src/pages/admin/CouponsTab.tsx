import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, type Coupon } from '../../lib/api'
import AdminDialog from './AdminDialog'
import { useAdmin } from './AdminContext'

const EMPTY_COUPON = { code: '', percent: '10', usageLimit: '', expiresAt: '' }

function NewCouponDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { token } = useAdmin()
  const [form, setForm] = useState(EMPTY_COUPON)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dirty = JSON.stringify(form) !== JSON.stringify(EMPTY_COUPON)

  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!token) return
    setBusy(true)
    setError('')
    try {
      await api.adminCreateCoupon(token, {
        code: form.code.trim().toUpperCase(),
        percent: Number(form.percent),
        usageLimit: form.usageLimit ? Number(form.usageLimit) : 0,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      })
      onCreated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the coupon')
      setBusy(false)
    }
  }

  return (
    <AdminDialog
      title="New coupon"
      size="narrow"
      onClose={onClose}
      onSubmit={create}
      dirty={dirty}
      busy={busy}
      error={error}
      actions={<button className="btn green" disabled={busy}>{busy ? 'Saving…' : 'Create coupon'}</button>}
    >
      <p className="hint" style={{ marginTop: 0 }}>A usage limit of 0 means unlimited.</p>
      <div className="admin-form-grid">
        <div className="field"><label htmlFor="c-code">Code</label><input id="c-code" required value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} placeholder="BUBU10" /></div>
        <div className="field"><label htmlFor="c-percent">Percent off</label><input id="c-percent" type="number" min="1" max="100" required value={form.percent} onChange={e => setForm(f => ({ ...f, percent: e.target.value }))} /></div>
        <div className="field"><label htmlFor="c-limit">Usage limit</label><input id="c-limit" type="number" min="0" value={form.usageLimit} onChange={e => setForm(f => ({ ...f, usageLimit: e.target.value }))} placeholder="0 = unlimited" /></div>
        <div className="field"><label htmlFor="c-expires">Expires</label><input id="c-expires" type="date" value={form.expiresAt} onChange={e => setForm(f => ({ ...f, expiresAt: e.target.value }))} /></div>
      </div>
    </AdminDialog>
  )
}

export default function CouponsTab() {
  const { token } = useAdmin()
  const [items, setItems] = useState<Coupon[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const [tick, setTick] = useState(0)
  const refresh = useCallback(() => setTick(t => t + 1), [])

  useEffect(() => {
    if (!token) return
    let alive = true
    api.adminCoupons(token)
      .then(data => { if (alive) { setItems(data); setError('') } })
      .catch(err => { if (alive) setError(err instanceof Error ? err.message : 'Could not load coupons') })
    return () => { alive = false }
  }, [token, tick])

  const toggle = async (coupon: Coupon) => {
    if (!token) return
    try {
      await api.adminUpdateCoupon(token, coupon._id, { active: !coupon.active })
      refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the coupon')
    }
  }

  return (
    <section>
      <div className="admin-bar">
        <h2 style={{ fontSize: 24 }}>Coupons</h2>
        <button className="btn primary" onClick={() => setCreating(true)}>New coupon</button>
      </div>
      {error && <div className="err" role="alert">{error}</div>}

      {creating && <NewCouponDialog onClose={() => setCreating(false)} onCreated={() => { setCreating(false); refresh() }} />}

      {!items && <p className="hint">Loading coupons…</p>}
      {items && (
        <div className="admin-scroll">
          <table className="admin-table">
            <thead><tr><th>Code</th><th>Percent</th><th>Used</th><th>Limit</th><th>Expires</th><th>State</th><th></th></tr></thead>
            <tbody>
              {items.map(c => (
                <tr key={c._id}>
                  <td><b>{c.code}</b></td>
                  <td className="num">{c.percent}%</td>
                  <td className="num">{c.usedCount}</td>
                  <td className="num">{c.usageLimit || 'Unlimited'}</td>
                  <td className="admin-note">{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : 'Never'}</td>
                  <td><span className={c.active ? 'admin-pill' : 'admin-pill off'}>{c.active ? 'Active' : 'Off'}</span></td>
                  <td><button className="link" style={{ border: 0, background: 'none', cursor: 'pointer' }} onClick={() => toggle(c)}>{c.active ? 'Deactivate' : 'Activate'}</button></td>
                </tr>
              ))}
              {!items.length && <tr><td colSpan={7} className="hint">No coupons yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
