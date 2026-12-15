import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, type Staff } from '../../lib/api'
import AdminDialog from './AdminDialog'
import { useAdmin } from './AdminContext'

const EMPTY_STAFF = { name: '', email: '', password: '', role: 'editor' }

function NewStaffDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { token } = useAdmin()
  const [form, setForm] = useState(EMPTY_STAFF)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dirty = JSON.stringify(form) !== JSON.stringify(EMPTY_STAFF)

  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!token) return
    setBusy(true)
    setError('')
    try {
      await api.adminCreateStaff(token, { ...form, email: form.email.trim().toLowerCase() })
      onCreated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the staff member')
      setBusy(false)
    }
  }

  return (
    <AdminDialog
      title="Add staff member"
      size="narrow"
      onClose={onClose}
      onSubmit={create}
      dirty={dirty}
      busy={busy}
      error={error}
      actions={<button className="btn green" disabled={busy}>{busy ? 'Saving…' : 'Add staff member'}</button>}
    >
      <p className="hint" style={{ marginTop: 0 }}>Admins see everything. Editors manage products, stock and orders only.</p>
      <div className="admin-form-grid">
        <div className="field"><label htmlFor="s-name">Name</label><input id="s-name" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
        <div className="field"><label htmlFor="s-email">Email</label><input id="s-email" type="email" required value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
        <div className="field"><label htmlFor="s-pass">Temporary password</label><input id="s-pass" type="password" autoComplete="new-password" minLength={8} required value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} /></div>
        <div className="field">
          <label htmlFor="s-role">Role</label>
          <select id="s-role" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>
    </AdminDialog>
  )
}

export default function UsersTab() {
  const { token, staff: me } = useAdmin()
  const [items, setItems] = useState<Staff[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const [tick, setTick] = useState(0)
  const refresh = useCallback(() => setTick(t => t + 1), [])

  useEffect(() => {
    if (!token) return
    let alive = true
    api.adminStaff(token)
      .then(data => { if (alive) { setItems(data); setError('') } })
      .catch(err => { if (alive) setError(err instanceof Error ? err.message : 'Could not load staff') })
    return () => { alive = false }
  }, [token, tick])

  const update = async (member: Staff, body: { role?: string; active?: boolean }) => {
    if (!token) return
    try {
      await api.adminUpdateStaff(token, member.id, body)
      refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the staff member')
    }
  }

  return (
    <section>
      <div className="admin-bar">
        <div>
          <h2 style={{ fontSize: 24 }}>Staff</h2>
          <p className="hint" style={{ margin: 0 }}>Admins see everything. Editors manage products, stock and orders only.</p>
        </div>
        <button className="btn primary" onClick={() => setCreating(true)}>Add staff</button>
      </div>
      {error && <div className="err" role="alert">{error}</div>}

      {creating && <NewStaffDialog onClose={() => setCreating(false)} onCreated={() => { setCreating(false); refresh() }} />}

      {!items && <p className="hint">Loading staff…</p>}
      {items && (
        <div className="admin-scroll">
          <table className="admin-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>State</th><th></th></tr></thead>
            <tbody>
              {items.map(member => {
                const self = member.id === me?.id
                return (
                  <tr key={member.id}>
                    <td><b>{member.name}</b></td>
                    <td className="admin-note">{member.email}</td>
                    <td>
                      <select value={member.role} disabled={self} onChange={e => update(member, { role: e.target.value })}>
                        <option value="editor">Editor</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td><span className={member.active ? 'admin-pill' : 'admin-pill off'}>{member.active ? 'Active' : 'Off'}</span></td>
                    <td>
                      <button
                        className="link"
                        style={{ border: 0, background: 'none', cursor: self ? 'not-allowed' : 'pointer' }}
                        disabled={self}
                        onClick={() => update(member, { active: !member.active })}
                      >{member.active ? 'Deactivate' : 'Activate'}</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
