import { useEffect, useState, type FormEvent } from 'react'
import { ApiError, api, prettyCategory, type ApiCategory, type ApiProduct, type Nutrition } from '../../lib/api'
import AdminDialog from './AdminDialog'
import { useAdmin } from './AdminContext'
import ImageUploader from './ImageUploader'

type PackRow = {
  key: string; labelEn: string; labelAr: string; size: string; units: string; price: string; compareAt: string
}

type FormState = {
  slug: string; nameEn: string; nameAr: string; category: string; flavour: string; mascot: string; color: string
  descriptionEn: string; descriptionAr: string; ingredientsEn: string; ingredientsAr: string
  allergenEn: string; allergenAr: string; storageEn: string; storageAr: string
  tags: string; stock: string; ageYears: string; best: boolean; active: boolean
  images: string[]; packs: PackRow[]; nutrition: Nutrition
}

const EMPTY_NUTRITION: Nutrition = { energy: '', fat: '', carbohydrate: '', sugars: '', fibre: '', protein: '', salt: '' }

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

const fromProduct = (p: ApiProduct | null): FormState => ({
  slug: p?.slug ?? '',
  nameEn: p?.name?.en ?? '',
  nameAr: p?.name?.ar ?? '',
  category: p?.category ?? 'fruit-bites',
  flavour: p?.flavour ?? '',
  mascot: p?.mascot ?? '',
  color: p?.color ?? '#ffd23f',
  descriptionEn: p?.description?.en ?? '',
  descriptionAr: p?.description?.ar ?? '',
  ingredientsEn: p?.ingredients?.en ?? '',
  ingredientsAr: p?.ingredients?.ar ?? '',
  allergenEn: p?.allergen?.en ?? '',
  allergenAr: p?.allergen?.ar ?? '',
  storageEn: p?.storage?.en ?? '',
  storageAr: p?.storage?.ar ?? '',
  tags: (p?.tags ?? []).join(' | '),
  stock: String(p?.stock ?? 0),
  ageYears: String(p?.ageYears ?? 1),
  best: p?.best ?? false,
  active: p?.active ?? true,
  images: p?.images ?? [],
  packs: (p?.packs?.length ? p.packs : [{ key: '1', label: { en: '1 pouch', ar: '' }, size: '40 g', units: 1, priceFils: 0, compareAtFils: null }])
    .map(pack => ({
      key: pack.key,
      labelEn: pack.label?.en ?? '',
      labelAr: pack.label?.ar ?? '',
      size: pack.size ?? '',
      units: String(pack.units),
      price: String(pack.priceFils / 100),
      compareAt: pack.compareAtFils ? String(pack.compareAtFils / 100) : '',
    })),
  nutrition: { ...EMPTY_NUTRITION, ...(p?.nutrition ?? {}) },
})

const NUTRIENTS: [keyof Nutrition, string][] = [
  ['energy', 'Energy'], ['fat', 'Fat'], ['carbohydrate', 'Carbohydrate'], ['sugars', 'Sugars'],
  ['fibre', 'Fibre'], ['protein', 'Protein'], ['salt', 'Salt'],
]

export default function ProductForm({ product, onDone, onCancel }: { product: ApiProduct | null; onDone: () => void; onCancel: () => void }) {
  const { token } = useAdmin()
  const [form, setForm] = useState<FormState>(() => fromProduct(product))
  const [loadedAt, setLoadedAt] = useState(product?.updatedAt)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // New products get their slug from the English name until the admin edits the slug directly.
  const [slugAuto, setSlugAuto] = useState(!product)
  const [categories, setCategories] = useState<ApiCategory[]>([])
  useEffect(() => {
    if (!token) return
    let alive = true
    api.adminCategories(token).then(list => { if (alive) setCategories(list) }).catch(() => {})
    return () => { alive = false }
  }, [token])
  // The product's own category stays choosable even before the list loads or if it is missing from it.
  const categoryOptions = categories.some(c => c.key === form.category)
    ? categories
    : [{ key: form.category, name: { en: prettyCategory(form.category), ar: '' }, active: true } as ApiCategory, ...categories]
  const [initial] = useState(() => JSON.stringify(form))
  const dirty = JSON.stringify(form) !== initial

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm(f => ({ ...f, [key]: value }))
  const setNameEn = (value: string) => setForm(f => ({ ...f, nameEn: value, slug: slugAuto ? slugify(value) : f.slug }))
  const setPack = (index: number, key: keyof PackRow, value: string) =>
    setForm(f => ({ ...f, packs: f.packs.map((row, i) => (i === index ? { ...row, [key]: value } : row)) }))

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!token) return
    setBusy(true)
    setError('')
    try {
      const body = {
        slug: form.slug.trim().toLowerCase(),
        name: { en: form.nameEn.trim(), ar: form.nameAr.trim() },
        description: { en: form.descriptionEn, ar: form.descriptionAr },
        ingredients: { en: form.ingredientsEn, ar: form.ingredientsAr },
        allergen: { en: form.allergenEn, ar: form.allergenAr },
        storage: { en: form.storageEn, ar: form.storageAr },
        category: form.category,
        flavour: form.flavour,
        mascot: form.mascot,
        color: form.color,
        tags: form.tags.split('|').map(t => t.trim()).filter(Boolean),
        images: form.images,
        // Stock is only sent when the admin changed it, so a sale during the
        // edit cannot be overwritten and does not block other edits.
        ...(Number(form.stock || 0) !== (product?.stock ?? 0)
          ? { stock: Number(form.stock || 0), stockUpdatedAt: loadedAt }
          : {}),
        best: form.best,
        active: form.active,
        ageYears: Number(form.ageYears || 1),
        nutrition: form.nutrition,
        packs: form.packs.map(row => ({
          key: row.key.trim(),
          label: { en: row.labelEn.trim(), ar: row.labelAr.trim() },
          size: row.size.trim(),
          units: Number(row.units || 0),
          priceFils: Math.round(Number(row.price || 0) * 100),
          compareAtFils: row.compareAt ? Math.round(Number(row.compareAt) * 100) : null,
        })),
      }
      await api.adminSaveProduct(token, product?._id ?? null, body)
      onDone()
    } catch (err) {
      const details = err instanceof ApiError ? err.details as { stock?: number; updatedAt?: string } | undefined : undefined
      if (details?.stock !== undefined && details.updatedAt) {
        // An order changed stock after this form opened. Show the new number
        // and the new timestamp so saving again keeps the other edits.
        setForm(f => ({ ...f, stock: String(details.stock) }))
        setLoadedAt(details.updatedAt)
        setError(`${err instanceof Error ? err.message : 'Stock changed'} The stock field now shows ${details.stock}. Save again to keep your other changes.`)
      } else {
        setError(err instanceof Error ? err.message : 'Could not save the product')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminDialog
      title={product ? `Edit ${product.name.en}` : 'New product'}
      onClose={onCancel}
      onSubmit={submit}
      dirty={dirty}
      busy={busy}
      error={error}
      actions={<button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>}
    >
      <div className="admin-form-grid">
        <div className="field"><label htmlFor="p-slug">Slug</label><input id="p-slug" required value={form.slug} onChange={e => { setSlugAuto(false); set('slug', e.target.value) }} placeholder="dino" /></div>
        <div className="field">
          <label htmlFor="p-cat">Category</label>
          <select id="p-cat" value={form.category} onChange={e => set('category', e.target.value)}>
            {categoryOptions.map(c => (
              <option key={c.key} value={c.key}>{c.name.en}{c.active ? '' : ' (hidden in store)'}</option>
            ))}
          </select>
        </div>
        <div className="field"><label htmlFor="p-name-en">Name (English)</label><input id="p-name-en" required value={form.nameEn} onChange={e => setNameEn(e.target.value)} /></div>
        <div className="field"><label htmlFor="p-name-ar">Name (Arabic)</label><input id="p-name-ar" dir="rtl" value={form.nameAr} onChange={e => set('nameAr', e.target.value)} /></div>
        <div className="field"><label htmlFor="p-flavour">Flavour</label><input id="p-flavour" value={form.flavour} onChange={e => set('flavour', e.target.value)} /></div>
        <div className="field"><label htmlFor="p-mascot">Mascot</label><input id="p-mascot" value={form.mascot} onChange={e => set('mascot', e.target.value)} /></div>
        <div className="field"><label htmlFor="p-color">Card colour</label><input id="p-color" value={form.color} onChange={e => set('color', e.target.value)} placeholder="#ffd23f" /></div>
        <div className="field"><label htmlFor="p-tags">Tags (separated by |)</label><input id="p-tags" value={form.tags} onChange={e => set('tags', e.target.value)} placeholder="Halal | Real fruit" /></div>

        <div className="field full"><label htmlFor="p-desc-en">Description (English)</label><textarea id="p-desc-en" rows={3} value={form.descriptionEn} onChange={e => set('descriptionEn', e.target.value)} /></div>
        <div className="field full"><label htmlFor="p-desc-ar">Description (Arabic)</label><textarea id="p-desc-ar" dir="rtl" rows={3} value={form.descriptionAr} onChange={e => set('descriptionAr', e.target.value)} /></div>
        <div className="field"><label htmlFor="p-ing-en">Ingredients (English)</label><textarea id="p-ing-en" rows={2} value={form.ingredientsEn} onChange={e => set('ingredientsEn', e.target.value)} /></div>
        <div className="field"><label htmlFor="p-ing-ar">Ingredients (Arabic)</label><textarea id="p-ing-ar" dir="rtl" rows={2} value={form.ingredientsAr} onChange={e => set('ingredientsAr', e.target.value)} /></div>
        <div className="field"><label htmlFor="p-all-en">Allergens (English)</label><textarea id="p-all-en" rows={2} value={form.allergenEn} onChange={e => set('allergenEn', e.target.value)} /></div>
        <div className="field"><label htmlFor="p-all-ar">Allergens (Arabic)</label><textarea id="p-all-ar" dir="rtl" rows={2} value={form.allergenAr} onChange={e => set('allergenAr', e.target.value)} /></div>
        <div className="field"><label htmlFor="p-st-en">Storage (English)</label><textarea id="p-st-en" rows={2} value={form.storageEn} onChange={e => set('storageEn', e.target.value)} /></div>
        <div className="field"><label htmlFor="p-st-ar">Storage (Arabic)</label><textarea id="p-st-ar" dir="rtl" rows={2} value={form.storageAr} onChange={e => set('storageAr', e.target.value)} /></div>

        <div className="full">
          <h4 style={{ marginBottom: 8 }}>Packs</h4>
          <div className="admin-note" style={{ marginBottom: 8 }}>Price per pack in AED. Compare-at is the crossed-out price, optional.</div>
          {form.packs.map((row, i) => (
            <div className="admin-pack" key={i}>
              <div className="field"><label>Key</label><input value={row.key} onChange={e => setPack(i, 'key', e.target.value)} /></div>
              <div className="field"><label>Label EN</label><input value={row.labelEn} onChange={e => setPack(i, 'labelEn', e.target.value)} /></div>
              <div className="field"><label>Size</label><input value={row.size} onChange={e => setPack(i, 'size', e.target.value)} /></div>
              <div className="field"><label>Units</label><input type="number" min="1" value={row.units} onChange={e => setPack(i, 'units', e.target.value)} /></div>
              <div className="field"><label>Price AED</label><input type="number" min="0" step="0.01" value={row.price} onChange={e => setPack(i, 'price', e.target.value)} /></div>
              <div className="field"><label>Compare AED</label><input type="number" min="0" step="0.01" value={row.compareAt} onChange={e => setPack(i, 'compareAt', e.target.value)} /></div>
              <button
                type="button"
                className="btn ghost"
                style={{ padding: '6px 10px' }}
                disabled={form.packs.length === 1}
                onClick={() => setForm(f => ({ ...f, packs: f.packs.filter((_, index) => index !== i) }))}
                aria-label="Remove pack"
              >×</button>
            </div>
          ))}
          <button
            type="button"
            className="btn ghost"
            onClick={() => setForm(f => ({ ...f, packs: [...f.packs, { key: '', labelEn: '', labelAr: '', size: '', units: '1', price: '0', compareAt: '' }] }))}
          >Add pack</button>
        </div>

        <div className="full">
          <h4 style={{ marginBottom: 8 }}>Nutrition (per 25 g)</h4>
          <div className="admin-form-grid">
            {NUTRIENTS.map(([key, label]) => (
              <div className="field" key={key}>
                <label htmlFor={`n-${key}`}>{label}</label>
                <input id={`n-${key}`} value={form.nutrition[key]} onChange={e => set('nutrition', { ...form.nutrition, [key]: e.target.value })} placeholder="0 g" />
              </div>
            ))}
          </div>
        </div>

        <div className="field"><label htmlFor="p-stock">Stock (units)</label><input id="p-stock" type="number" min="0" value={form.stock} onChange={e => set('stock', e.target.value)} /></div>
        <div className="field"><label htmlFor="p-age">Minimum age (years)</label><input id="p-age" type="number" min="0" value={form.ageYears} onChange={e => set('ageYears', e.target.value)} /></div>
        <div className="full" style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700, whiteSpace: 'nowrap' }}>
            <input type="checkbox" checked={form.best} onChange={e => set('best', e.target.checked)} /> Show as a lunchbox favourite
          </label>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700, whiteSpace: 'nowrap' }}>
            <input type="checkbox" checked={form.active} onChange={e => set('active', e.target.checked)} /> Active in the store
          </label>
        </div>

        <div className="full">
          <h4 style={{ marginBottom: 8 }}>Images</h4>
          <ImageUploader images={form.images} onChange={images => set('images', images)} />
        </div>
      </div>
    </AdminDialog>
  )
}
