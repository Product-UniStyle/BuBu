import { useCallback, useEffect, useState } from 'react'
import { ApiError, adminExportCsv, api, fils, type ApiProduct } from '../../lib/api'
import { aed } from '../../lib/pricing'
import { useAdmin } from './AdminContext'
import CsvUpload from './CsvUpload'
import ProductForm from './ProductForm'

export default function ProductsTab() {
  const { token } = useAdmin()
  const [items, setItems] = useState<ApiProduct[] | null>(null)
  const [editing, setEditing] = useState<ApiProduct | 'new' | null>(null)
  const [showImport, setShowImport] = useState(false)
  const [error, setError] = useState('')

  const [tick, setTick] = useState(0)
  const refresh = useCallback(() => setTick(t => t + 1), [])
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const remove = async (p: ApiProduct) => {
    if (!token) return
    if (!window.confirm(`Delete "${p.name.en}"? This cannot be undone.`)) return
    setDeletingId(p._id)
    setError('')
    try {
      await api.adminDeleteProduct(token, p._id)
      refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete the product')
    } finally {
      setDeletingId(null)
    }
  }

  useEffect(() => {
    if (!token) return
    let alive = true
    api.adminProducts(token)
      .then(data => { if (alive) { setItems(data); setError('') } })
      .catch(err => { if (alive) setError(err instanceof Error ? err.message : 'Could not load products') })
    return () => { alive = false }
  }, [token, tick])

  const download = async () => {
    if (!token) return
    try {
      const csv = await adminExportCsv(token)
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'bubu-products.csv'
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed')
    }
  }

  return (
    <section>
      <div className="admin-bar">
        <div>
          <h2 style={{ fontSize: 24 }}>Products</h2>
          <p className="hint" style={{ margin: 0 }}>{items?.length ?? 0} products, including inactive ones.</p>
        </div>
        <div className="admin-actions">
          <button className="btn ghost" onClick={download}>Export CSV</button>
          <button className="btn ghost" onClick={() => setShowImport(s => !s)}>
            {showImport ? 'Hide import' : 'Import CSV'}
          </button>
          <button className="btn primary" onClick={() => setEditing('new')}>New product</button>
        </div>
      </div>

      {error && <div className="err" role="alert">{error}</div>}

      {showImport && <CsvUpload onImported={() => { refresh(); setShowImport(false) }} />}

      {editing && (
        <ProductForm
          key={editing === 'new' ? 'new' : editing._id}
          product={editing === 'new' ? null : editing}
          onCancel={() => setEditing(null)}
          onDone={() => { setEditing(null); refresh() }}
        />
      )}

      {!items && <p className="hint">Loading products…</p>}
      {items && (
        <div className="admin-scroll">
          <table className="admin-table">
            <thead>
              <tr><th></th><th>Name</th><th>Slug</th><th>Category</th><th>Packs</th><th>From</th><th>Stock</th><th>State</th><th></th></tr>
            </thead>
            <tbody>
              {items.map(p => (
                <tr key={p._id}>
                  <td>{p.images?.[0] ? <img src={p.images[0]} alt="" /> : '—'}</td>
                  <td><b>{p.name?.en}</b><div className="admin-note" dir="rtl">{p.name?.ar}</div></td>
                  <td className="admin-note">{p.slug}</td>
                  <td>{p.category}</td>
                  <td className="num">{p.packs.length}</td>
                  <td className="num">{p.packs[0] ? aed(fils(p.packs[0].priceFils)) : '—'}</td>
                  <td className="num">{p.stock}</td>
                  <td><span className={p.active ? 'admin-pill' : 'admin-pill off'}>{p.active ? 'Active' : 'Hidden'}</span></td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="link" style={{ border: 0, background: 'none', cursor: 'pointer' }} onClick={() => setEditing(p)}>Edit</button>
                    {' · '}
                    <button
                      className="link"
                      style={{ border: 0, background: 'none', cursor: 'pointer', color: 'var(--berry)' }}
                      disabled={deletingId === p._id}
                      onClick={() => remove(p)}
                    >
                      {deletingId === p._id ? 'Deleting…' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
