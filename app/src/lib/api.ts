import fallbackImg from '../assets/range.jpg'

const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '')

export class ApiError extends Error {
  status: number
  details?: unknown
  constructor(status: number, message: string, details?: unknown) {
    super(message)
    this.status = status
    this.details = details
  }
}

type RequestOptions = {
  method?: string
  body?: unknown
  token?: string | null
  headers?: Record<string, string>
}

export async function request<T>(path: string, { method = 'GET', body, token, headers }: RequestOptions = {}): Promise<T> {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  let data: unknown
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!res.ok) {
    const info = data as { error?: string; details?: unknown } | null
    throw new ApiError(res.status, info?.error ?? 'Something went wrong', info?.details)
  }
  return data as T
}

export type Localized = { en: string; ar: string }
export type Address = { name: string; phone: string; emirate: string; area: string; street: string; notes: string }
export type Nutrition = {
  energy: string; fat: string; carbohydrate: string; sugars: string; fibre: string; protein: string; salt: string
}

export type ApiPack = {
  key: string
  label: Localized
  size: string
  units: number
  priceFils: number
  compareAtFils: number | null
}

export type ApiProduct = {
  _id: string
  slug: string
  name: Localized
  description: Localized
  category: string
  flavour: string
  mascot: string
  color: string
  ingredients: Localized
  allergen: Localized
  tags: string[]
  images: string[]
  packs: ApiPack[]
  nutrition: Nutrition
  storage: Localized
  ageYears: number
  stock: number
  best: boolean
  active: boolean
  updatedAt?: string
}

export type Pack = { k: string; l: string; s: string; units: number; price: number; was: number | null }

// The shape the existing store components already render.
export type Product = {
  id: string
  slug: string
  name: string
  ar: string
  cat: string
  catName: string
  catNameAr: string
  flavour: string
  mascot: string
  img: string
  images: string[]
  color: string
  price: number
  was: number | null
  best: boolean
  desc: string
  descAr: string
  ing: string
  ingAr: string
  allergen: string
  allergenAr: string
  tags: string[]
  stock: number
  packs: Pack[]
  nutrition: Nutrition
  storage: Localized
  ageYears: number
}

// A product's `category` is a category's key. Names, colours and pictures are
// edited on the admin Categories screen; CSV imports add new ones automatically.
export type ApiCategory = {
  _id: string
  key: string
  name: Localized
  subtitle: Localized
  color: string
  image: string
  order: number
  active: boolean
  /** Admin list only: how many products use this category. */
  products?: number
}

// "veggie-puff" -> "Veggie Puff", used until the category list has loaded.
export const prettyCategory = (key: string) =>
  key.split('-').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ')

export const fils = (n: number) => Math.round(n) / 100

export function mapProduct(p: ApiProduct, categories: Map<string, ApiCategory> = new Map()): Product {
  const category = categories.get(p.category)
  const first = p.packs?.[0]
  const images = p.images?.length ? p.images : [fallbackImg]
  return {
    id: p.slug,
    slug: p.slug,
    name: p.name?.en ?? '',
    ar: p.name?.ar ?? '',
    cat: p.category,
    catName: category?.name.en || prettyCategory(p.category),
    catNameAr: category?.name.ar ?? '',
    flavour: p.flavour,
    mascot: p.mascot,
    img: images[0],
    images,
    color: p.color,
    price: fils(first?.priceFils ?? 0),
    was: first?.compareAtFils ? fils(first.compareAtFils) : null,
    best: p.best,
    desc: p.description?.en ?? '',
    descAr: p.description?.ar ?? '',
    ing: p.ingredients?.en ?? '',
    ingAr: p.ingredients?.ar ?? '',
    allergen: p.allergen?.en ?? '',
    allergenAr: p.allergen?.ar ?? '',
    tags: p.tags ?? [],
    stock: p.stock ?? 0,
    packs: (p.packs ?? []).map(pack => ({
      k: pack.key,
      l: pack.label?.en || pack.key,
      s: pack.size,
      units: pack.units,
      price: fils(pack.priceFils),
      was: pack.compareAtFils ? fils(pack.compareAtFils) : null,
    })),
    nutrition: p.nutrition ?? { energy: '', fat: '', carbohydrate: '', sugars: '', fibre: '', protein: '', salt: '' },
    storage: p.storage ?? { en: '', ar: '' },
    ageYears: p.ageYears ?? 1,
  }
}

export const packsFor = (p: Product) => p.packs
export const packFor = (p: Product, key: string) => p.packs.find(x => x.k === key) ?? p.packs[0]
export const unit = (p: Product, key: string) => packFor(p, key)?.price ?? p.price

export type CartItemInput = { slug: string; packKey: string; qty: number }

export type QuoteLine = {
  slug: string
  name: Localized
  packKey: string
  packLabel: Localized
  units: number
  qty: number
  unitPriceFils: number
  lineFils: number
  image: string
}

export type Quote = {
  items: QuoteLine[]
  coupon: { code: string; percent: number } | null
  subtotalFils: number
  discountFils: number
  shippingFils: number
  codFeeFils: number
  vatFils: number
  totalFils: number
}

export type OrderItem = {
  productId: string
  slug: string
  name: Localized
  packKey: string
  packLabel: Localized
  image: string
  units: number
  qty: number
  unitPriceFils: number
}

export type Order = {
  id: string
  orderNo: string
  status: string
  email: string
  items: OrderItem[]
  address: Address
  couponCode: string | null
  subtotalFils: number
  discountFils: number
  shippingFils: number
  codFeeFils: number
  vatFils: number
  totalFils: number
  payment: { method: string; status: string }
  createdAt: string
}

export type OrderSummaryRow = {
  orderNo: string
  status: string
  totalFils: number
  itemCount: number
  area: string
  createdAt: string
  items: { slug: string; name: Localized; qty: number; packLabel: Localized; image: string }[]
}

export type Customer = {
  id: string
  email: string
  firstName: string
  lastName: string
  addresses: (Address & { _id: string })[]
  wishlist: string[]
}

export type Paged<T> = { items: T[]; total: number; page: number; pages: number; limit: number }

export type Staff = { id: string; name: string; email: string; role: 'admin' | 'editor'; active: boolean }

export type StockLog = {
  _id: string
  change: number
  previousStock: number
  newStock: number
  reason: string
  createdAt: string
  productId: { _id: string; slug: string; name: Localized } | string
}

export type Coupon = {
  _id: string
  code: string
  percent: number
  expiresAt: string | null
  usageLimit: number
  usedCount: number
  active: boolean
}

export type ImportRow = {
  line: number
  slug: string
  action: 'create' | 'update' | 'skip' | 'error'
  reason: string
  changes: string[]
}

export type ImportPreview = {
  rows: ImportRow[]
  counts: { create: number; update: number; skip: number; error: number }
  written?: number
  stockChanges?: number
  stockSnapshots?: Record<string, string>
  newCategories?: { key: string; name: string }[]
}

export const api = {
  products: () => request<ApiProduct[]>('/api/products'),
  categories: () => request<ApiCategory[]>('/api/categories'),
  product: (slug: string) => request<ApiProduct>(`/api/products/${encodeURIComponent(slug)}`),

  quote: (items: CartItemInput[], couponCode?: string | null) =>
    request<Quote>('/api/orders/quote', { method: 'POST', body: { items, couponCode: couponCode || null } }),

  createOrder: (body: { items: CartItemInput[]; couponCode?: string | null; address: Address; email?: string }, idempotencyKey: string, token?: string | null) =>
    request<Order>('/api/orders', { method: 'POST', body, token, headers: { 'Idempotency-Key': idempotencyKey } }),

  lookupOrder: (orderNo: string, email: string) =>
    request<Order>(`/api/orders/lookup?no=${encodeURIComponent(orderNo)}&email=${encodeURIComponent(email)}`),

  register: (body: { email: string; password: string; firstName: string; lastName?: string }) =>
    request<{ token: string; user: Customer }>('/api/auth/register', { method: 'POST', body }),
  login: (email: string, password: string) =>
    request<{ token: string; user: Customer }>('/api/auth/login', { method: 'POST', body: { email, password } }),
  forgot: (email: string) => request<{ ok: true }>('/api/auth/forgot', { method: 'POST', body: { email } }),
  reset: (token: string, password: string) =>
    request<{ token: string; user: Customer }>('/api/auth/reset', { method: 'POST', body: { token, password } }),
  me: (token: string) => request<{ user: Customer }>('/api/auth/me', { token }),

  accountOrders: (token: string) => request<OrderSummaryRow[]>('/api/account/orders', { token }),
  wishlist: (token: string) => request<{ slugs: string[] }>('/api/account/wishlist', { token }),
  toggleWishlist: (token: string, slug: string) =>
    request<{ slugs: string[] }>('/api/account/wishlist', { method: 'POST', token, body: { slug } }),
  addresses: (token: string) => request<(Address & { _id: string })[]>('/api/account/addresses', { token }),
  saveAddress: (token: string, address: Address) =>
    request<(Address & { _id: string })[]>('/api/account/addresses', { method: 'POST', token, body: address }),

  adminLogin: (email: string, password: string) =>
    request<{ token: string; staff: Staff }>('/api/admin/login', { method: 'POST', body: { email, password } }),
  adminMe: (token: string) => request<{ staff: Staff }>('/api/admin/me', { token }),

  adminProducts: (token: string, page = 1, limit = 20) =>
    request<Paged<ApiProduct>>(`/api/admin/products?page=${page}&limit=${limit}`, { token }),
  adminSaveProduct: (token: string, id: string | null, body: unknown) =>
    request<ApiProduct>(id ? `/api/admin/products/${id}` : '/api/admin/products', {
      method: id ? 'PUT' : 'POST', token, body,
    }),
  adminCategories: (token: string) => request<ApiCategory[]>('/api/admin/categories', { token }),
  adminSaveCategory: (token: string, id: string | null, body: unknown) =>
    request<ApiCategory>(id ? `/api/admin/categories/${id}` : '/api/admin/categories', {
      method: id ? 'PUT' : 'POST', token, body,
    }),
  adminDeleteProduct: (token: string, id: string) =>
    request<void>(`/api/admin/products/${id}`, { method: 'DELETE', token }),
  adminInventory: (token: string) =>
    request<{ threshold: number; products: ApiProduct[] }>('/api/admin/inventory', { token }),
  adminStockLogs: (token: string) => request<StockLog[]>('/api/admin/inventory/logs', { token }),
  adminAdjustStock: (token: string, id: string, change: number, reason: string) =>
    request<unknown>(`/api/admin/inventory/${id}/adjust`, { method: 'POST', token, body: { change, reason } }),

  adminOrders: (token: string, status?: string) =>
    request<Order[]>(`/api/admin/orders${status ? `?status=${encodeURIComponent(status)}` : ''}`, { token }),
  adminSetOrderStatus: (token: string, id: string, status: string) =>
    request<Order>(`/api/admin/orders/${id}/status`, { method: 'PATCH', token, body: { status } }),

  adminCoupons: (token: string) => request<Coupon[]>('/api/admin/coupons', { token }),
  adminCreateCoupon: (token: string, body: unknown) =>
    request<Coupon>('/api/admin/coupons', { method: 'POST', token, body }),
  adminUpdateCoupon: (token: string, id: string, body: unknown) =>
    request<Coupon>(`/api/admin/coupons/${id}`, { method: 'PUT', token, body }),
  adminDeactivateCoupon: (token: string, id: string) =>
    request<Coupon>(`/api/admin/coupons/${id}`, { method: 'DELETE', token }),

  adminStaff: (token: string) => request<Staff[]>('/api/admin/staff', { token }),
  adminCreateStaff: (token: string, body: unknown) =>
    request<Staff>('/api/admin/staff', { method: 'POST', token, body }),
  adminUpdateStaff: (token: string, id: string, body: unknown) =>
    request<Staff>(`/api/admin/staff/${id}`, { method: 'PUT', token, body }),
}

async function multipart<T>(path: string, form: FormData, token: string): Promise<T> {
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  const text = await res.text()
  let data: unknown
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!res.ok) {
    const info = data as { error?: string; details?: unknown } | null
    throw new ApiError(res.status, info?.error ?? 'Upload failed', info?.details)
  }
  return data as T
}

export const adminUploadImage = (token: string, file: File) => {
  const form = new FormData()
  form.append('image', file)
  return multipart<{ url: string }>('/api/admin/products/upload', form, token)
}

export const adminImportCsv = (
  token: string, file: File, write: boolean, stockSnapshots?: Record<string, string>,
) => {
  const form = new FormData()
  form.append('file', file)
  if (stockSnapshots) form.append('stockSnapshots', JSON.stringify(stockSnapshots))
  return multipart<ImportPreview>(`/api/admin/products/import${write ? '?write=true' : ''}`, form, token)
}

// Kept as raw bytes: reading it as text would drop the mark Excel needs to show Arabic.
export async function adminTemplateCsv(token: string): Promise<Blob> {
  const res = await fetch(BASE + '/api/admin/products/template', { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new ApiError(res.status, 'Could not download the template')
  return res.blob()
}

export async function adminExportCsv(token: string): Promise<string> {
  const res = await fetch(BASE + '/api/admin/products/export', { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new ApiError(res.status, 'Export failed')
  return res.text()
}
