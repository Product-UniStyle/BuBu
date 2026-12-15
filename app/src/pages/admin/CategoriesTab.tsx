import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, type ApiCategory } from '../../lib/api'
import AdminDialog from './AdminDialog'
import { useAdmin } from './AdminContext'
import ImageUploader from './ImageUploader'

const toCode = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

type FormState = {
  nameEn: string; nameAr: string; subtitleEn: string; subtitleAr: string
  color: string; image: string; order: string; active: boolean
}

const fromCategory = (c: ApiCategory | null): FormState => ({
  nameEn: c?.name.en ?? '',
  nameAr: c?.name.ar ?? '',
  subtitleEn: c?.subtitle?.en ?? '',
  subtitleAr: c?.subtitle?.ar ?? '',
  color: c?.color ?? '',
  image: c?.image ?? '',
  order: String(c?.order ?? 100),
  active: c?.active ?? true,
})

function CategoryDialog({ category, onClose, onSaved }: { category: ApiCategory | null; onClose: () => void; onSaved: () => void }) {
  const { token } = useAdmin()
  const [form, setForm] = useState(() => fromCategory(category))
  const [initial] = useState(() => JSON.stringify(form))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm(f => ({ ...f, [key]: value }))

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!token) return
    setBusy(true)
    setError('')
    try {
      await api.adminSaveCategory(token, category?._id ?? null, {
        name: { en: form.nameEn.trim(), ar: form.nameAr.trim() },
        subtitle: { en: form.subtitleEn.trim(), ar: form.subtitleAr.trim() },
        color: form.color,
        image: form.image,
        order: Number(form.order || 100),
        active: form.active,
      })
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the category')
      setBusy(false)
    }
  }

  const code = category?.key ?? toCode(form.nameEn)

  return (
    <AdminDialog
      title={category ? `Edit ${category.name.en}` : 'New category'}
      size="narrow"
      onClose={onClose}
      onSubmit={save}
      dirty={JSON.stringify(form) !== initial}
      busy={busy}
      error={error}
      actions={<button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save category'}</button>}
    >
      <div className="admin-form-grid">
        <div className="field"><label htmlFor="cat-name-en">Name (English)</label><input id="cat-name-en" required value={form.nameEn} onChange={e => set('nameEn', e.target.value)} placeholder="Veggie Puffs" /></div>
        <div className="field"><label htmlFor="cat-name-ar">Name (Arabic)</label><input id="cat-name-ar" dir="rtl" value={form.nameAr} onChange={e => set('nameAr', e.target.value)} /></div>
        <div className="field full admin-note">
          Code used in the CSV <b>category</b> column: <code>{code || '…'}</code>
          {category && ' (this never changes, so existing products and CSV files keep working)'}
        </div>
        <div className="field"><label htmlFor="cat-sub-en">Short line on the home page (English)</label><input id="cat-sub-en" value={form.subtitleEn} onChange={e => set('subtitleEn', e.target.value)} placeholder="Crunchy and light" /></div>
        <div className="field"><label htmlFor="cat-sub-ar">Short line on the home page (Arabic)</label><input id="cat-sub-ar" dir="rtl" value={form.subtitleAr} onChange={e => set('subtitleAr', e.target.value)} /></div>
        <div className="field">
          <label htmlFor="cat-color">Box colour on the home page</label>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input id="cat-color" type="color" value={form.color || '#1f6b35'} onChange={e => set('color', e.target.value)} style={{ width: 56, height: 40, padding: 2 }} />
            {form.color
              ? <button type="button" className="link" style={{ border: 0, background: 'none', cursor: 'pointer' }} onClick={() => set('color', '')}>Use automatic colour</button>
              : <span className="admin-note">Automatic</span>}
          </div>
        </div>
        <div className="field"><label htmlFor="cat-order">Position (smaller shows first)</label><input id="cat-order" type="number" min="0" value={form.order} onChange={e => set('order', e.target.value)} /></div>
        <div className="full">
          <h4 style={{ marginBottom: 8 }}>Picture on the home page box</h4>
          <p className="admin-note" style={{ marginTop: 0 }}>Optional. Without one, the box shows a BUBU mascot.</p>
          <ImageUploader images={form.image ? [form.image] : []} onChange={list => set('image', list[list.length - 1] ?? '')} />
        </div>
        <label className="full" style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700 }}>
          <input type="checkbox" checked={form.active} onChange={e => set('active', e.target.checked)} /> Show this category in the store
        </label>
      </div>
    </AdminDialog>
  )
}

export default function CategoriesTab() {
  const { token } = useAdmin()
  const [items, setItems] = useState<ApiCategory[] | null>(null)
  const [editing, setEditing] = useState<ApiCategory | 'new' | null>(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const refresh = useCallback(() => setTick(t => t + 1), [])

  useEffect(() => {
    if (!token) return
    let alive = true
    api.adminCategories(token)
      .then(list => { if (alive) { setItems(list); setError('') } })
      .catch(err => { if (alive) setError(err instanceof Error ? err.message : 'Could not load categories') })
    return () => { alive = false }
  }, [token, tick])

  return (
    <section>
      <div className="admin-bar">
        <div>
          <h2 style={{ fontSize: 24 }}>Categories</h2>
          <p className="hint" style={{ margin: 0 }}>
            A new category in a CSV import is added here by itself. Use this page to add Arabic names, pictures and colours.
          </p>
        </div>
        <button className="btn primary" onClick={() => setEditing('new')}>New category</button>
      </div>
      {error && <div className="err" role="alert">{error}</div>}

      {editing && (
        <CategoryDialog
          key={editing === 'new' ? 'new' : editing._id}
          category={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); refresh() }}
        />
      )}

      {!items && <p className="hint">Loading categories…</p>}
      {items && (
        <div className="admin-scroll">
          <table className="admin-table">
            <thead><tr><th></th><th>Name</th><th>Code</th><th>Products</th><th>Position</th><th>In store</th><th></th></tr></thead>
            <tbody>
              {items.map(c => (
                <tr key={c._id}>
                  <td>
                    {c.image
                      ? <img src={c.image} alt="" />
                      : <span aria-hidden="true" style={{ display: 'inline-block', width: 28, height: 28, borderRadius: '50%', background: c.color || 'var(--line)' }} />}
                  </td>
                  <td><b>{c.name.en}</b><div className="admin-note" dir="rtl">{c.name.ar || '—'}</div></td>
                  <td className="admin-note">{c.key}</td>
                  <td className="num">{c.products ?? 0}</td>
                  <td className="num">{c.order}</td>
                  <td>
                    <span className={c.active ? 'admin-pill' : 'admin-pill off'}>{c.active ? 'Shown' : 'Hidden'}</span>
                    {c.active && !c.products && <div className="admin-note">Not shown until it has products</div>}
                  </td>
                  <td><button className="link" style={{ border: 0, background: 'none', cursor: 'pointer' }} onClick={() => setEditing(c)}>Edit</button></td>
                </tr>
              ))}
              {!items.length && <tr><td colSpan={7} className="hint">No categories yet. They are added when products use them.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
