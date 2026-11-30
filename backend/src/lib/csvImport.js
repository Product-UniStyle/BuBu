// CSV import/export. Pure functions only, so the parser can be tested without a database.

export const CSV_COLUMNS = [
  'slug', 'name_en', 'name_ar', 'description_en', 'description_ar', 'category', 'flavour', 'mascot', 'color',
  'ingredients_en', 'ingredients_ar', 'allergen_en', 'allergen_ar', 'tags', 'packs',
  'stock', 'best', 'active', 'image1', 'image2', 'image3', 'image4',
  'nutrition_energy', 'nutrition_fat', 'nutrition_carbohydrate', 'nutrition_sugars',
  'nutrition_fibre', 'nutrition_protein', 'nutrition_salt', 'storage_en', 'storage_ar', 'age_years',
]

const PRICE = /^\d+(\.\d{1,2})?$/
const TRUTHY = new Set(['true', '1', 'yes', 'y'])
const FALSY = new Set(['false', '0', 'no', 'n'])

export function parseCsv(text) {
  const src = String(text).replace(/^\uFEFF/, '')
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') { field += '"'; i++ } else quoted = false
      } else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = '' }
    else if (c !== '\r') field += c
  }
  if (field.length || row.length) { row.push(field); rows.push(row) }
  return rows.filter(r => r.some(v => v.trim() !== ''))
}

// Reverses the apostrophe export adds to stop spreadsheet formula injection.
const stripFormulaPrefix = s =>
  s.startsWith("'") && /^[=+\-@]/.test(s.slice(1)) ? s.slice(1) : s

const slugify = s => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

export function rowsToObjects(rows) {
  if (!rows.length) return []
  const headers = rows[0].map(h => h.trim().toLowerCase())
  return rows.slice(1).map((cells, i) => {
    const values = {}
    headers.forEach((h, j) => { if (h) values[h] = stripFormulaPrefix((cells[j] ?? '').trim()) })
    return { line: i + 2, values }
  })
}

// key:units:priceAED:size[:compareAtAED], packs separated by |
export function parsePacks(value) {
  const parts = String(value).split('|').map(s => s.trim()).filter(Boolean)
  if (!parts.length) throw new Error('packs is empty')
  const seen = new Set()
  return parts.map(part => {
    const bits = part.split(':').map(s => s.trim())
    if (bits.length !== 4 && bits.length !== 5) {
      throw new Error(`Pack "${part}" must be key:units:priceAED:size[:compareAtAED]`)
    }
    const [key, unitsRaw, priceRaw, size, compareRaw] = bits
    if (!key) throw new Error(`Pack "${part}" has no key`)
    if (seen.has(key)) throw new Error(`Pack key "${key}" appears twice`)
    seen.add(key)
    if (!/^\d+$/.test(unitsRaw) || Number(unitsRaw) < 1) throw new Error(`Pack "${key}" units must be a whole number above 0`)
    if (!PRICE.test(priceRaw)) throw new Error(`Pack "${key}" price must be a number such as 9 or 9.50`)
    if (compareRaw && !PRICE.test(compareRaw)) throw new Error(`Pack "${key}" compare-at price must be a number such as 11`)
    return {
      key,
      units: Number(unitsRaw),
      priceFils: Math.round(Number(priceRaw) * 100),
      size,
      compareAtFils: compareRaw ? Math.round(Number(compareRaw) * 100) : null,
    }
  })
}

export function packsToCsv(packs = []) {
  return packs
    .map(p => {
      const price = p.priceFils / 100
      const parts = [p.key, p.units, price, p.size ?? '']
      if (p.compareAtFils) parts.push(p.compareAtFils / 100)
      return parts.join(':')
    })
    .join('|')
}

const packShape = packs => (packs ?? []).map(p => ({
  key: p.key, units: p.units, priceFils: p.priceFils, size: p.size ?? '', compareAtFils: p.compareAtFils ?? null,
}))

const withLabels = (packs, existingPacks = []) =>
  packs.map(p => {
    const old = (existingPacks ?? []).find(e => e.key === p.key)
    return {
      ...p,
      label: old?.label ?? { en: `${p.units} pack${p.units === 1 ? '' : 's'}`, ar: `${p.units} عبوة` },
    }
  })

function parseBool(value, field) {
  const v = value.toLowerCase()
  if (TRUTHY.has(v)) return true
  if (FALSY.has(v)) return false
  throw new Error(`${field} must be true or false`)
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

// Builds the patch a row asks for, leaving out blank cells so existing values stay.
function patchFromRow(values, existing) {
  const patch = {}
  const changes = []
  const localized = { name: ['name_en', 'name_ar'], description: ['description_en', 'description_ar'], ingredients: ['ingredients_en', 'ingredients_ar'], allergen: ['allergen_en', 'allergen_ar'], storage: ['storage_en', 'storage_ar'] }
  for (const [field, [en, ar]] of Object.entries(localized)) {
    for (const [key, column] of [['en', en], ['ar', ar]]) {
      const value = values[column]
      if (value === undefined || value === '') continue
      const next = { ...(patch[field] ?? existing?.[field] ?? { en: '', ar: '' }), [key]: value }
      patch[field] = next
      if (!same(next, existing?.[field] ?? { en: '', ar: '' })) changes.push(`${field}.${key}`)
    }
  }
  for (const field of ['category', 'flavour', 'mascot', 'color']) {
    const value = values[field]
    if (value === undefined || value === '') continue
    patch[field] = value
    if (value !== (existing?.[field] ?? '')) changes.push(field)
  }
  if (values.tags) {
    const tags = values.tags.split('|').map(t => t.trim()).filter(Boolean)
    patch.tags = tags
    if (!same(tags, existing?.tags ?? [])) changes.push('tags')
  }
  if (values.packs) {
    const packs = withLabels(parsePacks(values.packs), existing?.packs)
    patch.packs = packs
    if (!same(packShape(packs), packShape(existing?.packs))) changes.push('packs')
  }
  if (values.stock !== undefined && values.stock !== '') {
    if (!/^\d+$/.test(values.stock)) throw new Error('stock must be a whole number, 0 or more')
    const stock = Number(values.stock)
    patch.stock = stock
    if (stock !== (existing?.stock ?? 0)) changes.push('stock')
  }
  if (values.age_years !== undefined && values.age_years !== '') {
    if (!/^\d+$/.test(values.age_years)) throw new Error('age_years must be a whole number of years')
    const ageYears = Number(values.age_years)
    patch.ageYears = ageYears
    if (ageYears !== (existing?.ageYears ?? 1)) changes.push('age_years')
  }
  for (const field of ['best', 'active']) {
    if (values[field] === undefined || values[field] === '') continue
    const flag = parseBool(values[field], field)
    patch[field] = flag
    if (flag !== Boolean(existing?.[field])) changes.push(field)
  }
  const images = ['image1', 'image2', 'image3', 'image4'].map(k => values[k]).filter(Boolean)
  if (images.length) {
    patch.images = images
    if (!same(images, existing?.images ?? [])) changes.push('images')
  }
  const nutrition = {}
  for (const nutrient of ['energy', 'fat', 'carbohydrate', 'sugars', 'fibre', 'protein', 'salt']) {
    const value = values[`nutrition_${nutrient}`]
    if (value === undefined || value === '') continue
    nutrition[nutrient] = value
    if (value !== (existing?.nutrition?.[nutrient] ?? '')) changes.push(`nutrition.${nutrient}`)
  }
  if (Object.keys(nutrition).length) patch.nutrition = { ...(existing?.nutrition ?? {}), ...nutrition }
  return { patch, changes }
}

// Preview: nothing is written here. action is create, update, skip or error.
export function buildPreview({ rows, existingProducts = [] }) {
  const bySlug = new Map(existingProducts.map(p => [p.slug, p]))
  const seen = new Set()
  const out = []
  for (const { line, values } of rows) {
    const slug = (values.slug ?? '').toLowerCase() || slugify(values.name_en ?? '')
    if (!slug) { out.push({ line, slug: '', action: 'error', reason: 'slug or name_en is required', changes: [] }); continue }
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) { out.push({ line, slug, action: 'error', reason: 'slug may only use lowercase letters, numbers and dashes', changes: [] }); continue }
    if (seen.has(slug)) { out.push({ line, slug, action: 'error', reason: 'duplicate slug in this file', changes: [] }); continue }
    seen.add(slug)
    try {
      const existing = bySlug.get(slug)
      const { patch, changes } = patchFromRow(values, existing)
      if (!existing) {
        if (!patch.name?.en) throw new Error('name_en is required for a new product')
        if (!patch.category) throw new Error('category is required for a new product')
        const doc = {
          slug,
          name: { en: '', ar: '' }, description: { en: '', ar: '' }, ingredients: { en: '', ar: '' },
          allergen: { en: '', ar: '' }, storage: { en: '', ar: '' },
          category: '', flavour: '', mascot: '', color: '#ffd23f', tags: [], images: [], packs: [],
          nutrition: { energy: '', fat: '', carbohydrate: '', sugars: '', fibre: '', protein: '', salt: '' },
          ageYears: 1, stock: 0, best: false, active: true,
          ...patch,
        }
        if (!doc.nutrition.energy && doc.nutrition.energy !== '') doc.nutrition.energy = ''
        // A product with no pricing yet has nothing to sell - keep it off the live store until staff adds packs.
        if (!doc.packs.length) doc.active = false
        out.push({ line, slug, action: 'create', reason: '', changes: Object.keys(patch), doc })
      } else if (!changes.length) {
        out.push({ line, slug, action: 'skip', reason: 'No changes', changes: [] })
      } else {
        out.push({ line, slug, action: 'update', reason: '', changes, patch })
      }
    } catch (err) {
      out.push({ line, slug, action: 'error', reason: err.message, changes: [] })
    }
  }
  const count = action => out.filter(r => r.action === action).length
  // updatedAt of every product whose stock the file would change. The client
  // sends this back with the import so a sale made after the preview is kept.
  const stockSnapshots = {}
  for (const row of out) {
    if (row.action !== 'update' || row.patch?.stock === undefined) continue
    const existing = bySlug.get(row.slug)
    if (existing?.updatedAt) stockSnapshots[row.slug] = new Date(existing.updatedAt).toISOString()
  }
  return {
    rows: out.map(({ doc, patch, ...rest }) => rest),
    counts: { create: count('create'), update: count('update'), skip: count('skip'), error: count('error') },
    stockSnapshots,
    _write: out,
  }
}

export function csvCell(value) {
  let s = value === null || value === undefined ? '' : String(value)
  // Prevent spreadsheet formula injection.
  if (/^[=+\-@]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function valueFor(p, column) {
  const nutritionKey = column.startsWith('nutrition_') ? column.slice('nutrition_'.length) : null
  if (nutritionKey) return p.nutrition?.[nutritionKey] ?? ''
  switch (column) {
    case 'slug': return p.slug
    case 'name_en': return p.name?.en ?? ''
    case 'name_ar': return p.name?.ar ?? ''
    case 'description_en': return p.description?.en ?? ''
    case 'description_ar': return p.description?.ar ?? ''
    case 'ingredients_en': return p.ingredients?.en ?? ''
    case 'ingredients_ar': return p.ingredients?.ar ?? ''
    case 'allergen_en': return p.allergen?.en ?? ''
    case 'allergen_ar': return p.allergen?.ar ?? ''
    case 'storage_en': return p.storage?.en ?? ''
    case 'storage_ar': return p.storage?.ar ?? ''
    case 'category': return p.category ?? ''
    case 'flavour': return p.flavour ?? ''
    case 'mascot': return p.mascot ?? ''
    case 'color': return p.color ?? ''
    case 'tags': return (p.tags ?? []).join('|')
    case 'packs': return packsToCsv(p.packs)
    case 'stock': return p.stock ?? 0
    case 'best': return p.best ? 'true' : 'false'
    case 'active': return p.active ? 'true' : 'false'
    case 'image1': return p.images?.[0] ?? ''
    case 'image2': return p.images?.[1] ?? ''
    case 'image3': return p.images?.[2] ?? ''
    case 'image4': return p.images?.[3] ?? ''
    case 'age_years': return p.ageYears ?? 1
    default: return ''
  }
}

export function productsToCsv(products) {
  const lines = [CSV_COLUMNS.join(',')]
  for (const p of products) lines.push(CSV_COLUMNS.map(c => csvCell(valueFor(p, c))).join(','))
  return lines.join('\r\n') + '\r\n'
}
