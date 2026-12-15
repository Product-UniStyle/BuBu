import { Router } from 'express'
import multer from 'multer'
import mongoose from 'mongoose'
import { z } from 'zod'
import Product from '../../models/Product.js'
import StockLog from '../../models/StockLog.js'
import Order from '../../models/Order.js'
import Category from '../../models/Category.js'
import { categoryKey, ensureCategories } from '../../lib/categories.js'
import { ApiError, asyncHandler } from '../../lib/errors.js'
import { buildPreview, parseCsv, productsToCsv, rowsToObjects, templateCsv } from '../../lib/csvImport.js'
import { detectImageType } from '../../lib/uploads.js'
import { uploadImageToS3 } from '../../lib/s3.js'

const router = Router()

const localizedInput = z.object({
  en: z.string().trim().optional(),
  ar: z.string().trim().optional(),
}).optional()

const packInput = z.object({
  key: z.string().trim().min(1),
  label: localizedInput,
  size: z.string().trim().optional(),
  units: z.number().int().positive(),
  priceFils: z.number().int().nonnegative(),
  compareAtFils: z.number().int().nonnegative().nullable().optional(),
})

const nutritionInput = z.object({
  energy: z.string().optional(), fat: z.string().optional(), carbohydrate: z.string().optional(),
  sugars: z.string().optional(), fibre: z.string().optional(), protein: z.string().optional(), salt: z.string().optional(),
}).optional()

const productInput = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9-]*$/, 'Use lowercase letters, numbers and dashes'),
  name: z.object({ en: z.string().trim().min(1), ar: z.string().trim().optional() }),
  description: localizedInput,
  ingredients: localizedInput,
  allergen: localizedInput,
  storage: localizedInput,
  category: z.string().transform(categoryKey).pipe(z.string().min(1, 'Choose a category')),
  flavour: z.string().trim().optional(),
  mascot: z.string().trim().optional(),
  color: z.string().trim().optional(),
  tags: z.array(z.string()).optional(),
  images: z.array(z.string()).optional(),
  packs: z.array(packInput).min(1),
  nutrition: nutritionInput,
  ageYears: z.number().int().nonnegative().optional(),
  stock: z.number().int().nonnegative().optional(),
  // The product's updatedAt when the form was opened. Used only to detect a
  // stock change made by an order after the form was loaded.
  stockUpdatedAt: z.string().trim().optional(),
  best: z.boolean().optional(),
  active: z.boolean().optional(),
})

const uploadImage = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } })
const uploadCsv = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } })

const stockConflict = product => ({ stock: product.stock, updatedAt: product.updatedAt })
const stockMoved = product =>
  `Stock is now ${product.stock} because an order changed it. Reopen the product before saving its stock.`

function readStockSnapshots(raw) {
  if (raw === undefined || raw === null || raw === '') return {}
  if (typeof raw !== 'string') return z.record(z.string(), z.string()).parse(raw)
  try {
    return z.record(z.string(), z.string()).parse(JSON.parse(raw))
  } catch {
    throw new ApiError(400, 'The stock check data could not be read. Preview the file again.')
  }
}

const listQuery = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  limit: z.coerce.number().int().min(1).max(100).catch(20),
})

router.get('/', asyncHandler(async (req, res) => {
  const { page: asked, limit } = listQuery.parse(req.query)
  const total = await Product.countDocuments()
  const pages = Math.max(1, Math.ceil(total / limit))
  // Asking past the last page (say, after deleting its only product) returns the last page.
  const page = Math.min(asked, pages)
  // _id breaks ties so products with the same createdAt never repeat or vanish across pages.
  const items = await Product.find()
    .sort({ createdAt: 1, _id: 1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean()
  res.json({ items, total, page, pages, limit })
}))

router.get('/export', asyncHandler(async (_req, res) => {
  const products = await Product.find().sort({ createdAt: 1 }).lean()
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="bubu-products-${new Date().toISOString().slice(0, 10)}.csv"`)
  res.send(productsToCsv(products))
}))

// An empty file to fill in, with one example row. The example uses a category that
// already exists, so trying the template does not add a new one.
router.get('/template', asyncHandler(async (_req, res) => {
  const first = await Category.findOne({ active: true }).sort({ order: 1, 'name.en': 1 }).lean()
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename="bubu-products-template.csv"')
  res.send(templateCsv(first?.key))
}))

router.get('/:id', asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).lean()
  if (!product) throw new ApiError(404, 'Product not found')
  res.json(product)
}))

router.post('/', asyncHandler(async (req, res) => {
  const { stockUpdatedAt: _ignored, ...body } = productInput.parse(req.body)
  if (await Product.exists({ slug: body.slug })) throw new ApiError(409, 'That slug is already used')
  const product = await Product.create({
    ...body,
    name: { en: body.name.en, ar: body.name.ar ?? '' },
    stock: body.stock ?? 0,
  })
  if (product.stock > 0) {
    await StockLog.create({
      productId: product._id, change: product.stock, previousStock: 0, newStock: product.stock,
      reason: 'initial', staffId: req.staff._id,
    })
  }
  await ensureCategories([product.category])
  res.status(201).json(product)
}))

router.put('/:id', asyncHandler(async (req, res) => {
  const body = productInput.partial().parse(req.body)
  const current = await Product.findById(req.params.id)
  if (!current) throw new ApiError(404, 'Product not found')
  if (body.slug && body.slug !== current.slug && (await Product.exists({ slug: body.slug }))) {
    throw new ApiError(409, 'That slug is already used')
  }

  const stockChanging = body.stock !== undefined && body.stock !== current.stock
  if (stockChanging) {
    const seen = body.stockUpdatedAt ? new Date(body.stockUpdatedAt) : null
    const currentStamp = current.updatedAt instanceof Date ? current.updatedAt.getTime() : null
    if (!seen || Number.isNaN(seen.getTime()) || currentStamp === null || seen.getTime() !== currentStamp) {
      throw new ApiError(409, stockMoved(current), stockConflict(current))
    }
  }

  const fields = {}
  for (const [field, value] of Object.entries(body)) {
    if (field === 'stock' || field === 'stockUpdatedAt') continue
    if (field === 'name') fields.name = { en: value.en ?? current.name.en, ar: value.ar ?? current.name.ar }
    else fields[field] = value
  }
  if (stockChanging) fields.stock = body.stock

  // Only the stock write carries the timestamp, so a sale that lands between
  // the check above and this write still makes the update miss.
  const filter = stockChanging
    ? { _id: current._id, updatedAt: current.updatedAt }
    : { _id: current._id }
  const product = await Product.findOneAndUpdate(
    filter,
    { $set: fields },
    { new: true, runValidators: true },
  )
  if (!product) {
    const now = await Product.findById(current._id)
    if (!now) throw new ApiError(404, 'Product not found')
    throw new ApiError(409, stockMoved(now), stockConflict(now))
  }

  if (stockChanging) {
    await StockLog.create({
      productId: product._id,
      change: body.stock - current.stock,
      previousStock: current.stock,
      newStock: body.stock,
      reason: 'admin edit',
      staffId: req.staff._id,
    })
  }
  if (body.category) await ensureCategories([product.category])
  res.json(product)
}))

// Admins and editors can delete (the products router already requires one of those roles).
// Only a product nobody has ordered or adjusted stock on can be hard-deleted - otherwise
// deactivate it instead, so order history and stock logs keep a valid product reference.
router.delete('/:id', asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
  if (!product) throw new ApiError(404, 'Product not found')
  const [hasOrders, hasStockLogs] = await Promise.all([
    Order.exists({ 'items.productId': product._id }),
    StockLog.exists({ productId: product._id }),
  ])
  if (hasOrders || hasStockLogs) {
    throw new ApiError(409, 'This product has order or stock history, so it cannot be deleted. Set it inactive instead.')
  }
  await Product.deleteOne({ _id: product._id })
  res.status(204).end()
}))

router.post('/upload', uploadImage.single('image'), asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Choose a JPEG, PNG or WebP image up to 5 MB')
  const type = detectImageType(req.file.buffer)
  if (!type) throw new ApiError(400, 'That file is not a JPEG, PNG or WebP image')
  const url = await uploadImageToS3(req.file.buffer, type)
  res.status(201).json({ url })
}))

router.post('/import', uploadCsv.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Choose a CSV file')
  const snapshots = readStockSnapshots(req.body?.stockSnapshots)
  const rows = rowsToObjects(parseCsv(req.file.buffer.toString('utf8')))
  if (!rows.length) throw new ApiError(400, 'That file has no rows')
  const [existing, categories] = await Promise.all([Product.find().lean(), Category.find({}, { key: 1 }).lean()])
  const preview = buildPreview({ rows, existingProducts: existing, existingCategories: categories.map(c => c.key) })
  const { _write, ...visible } = preview
  const write = req.query.write === 'true'

  if (!write) return res.json(visible)
  if (preview.counts.error) {
    throw new ApiError(400, 'Fix the errors in the file before importing', visible.rows.filter(r => r.action === 'error'))
  }

  const creates = _write.filter(row => row.action === 'create')
  const updates = _write.filter(row => row.action === 'update')
  const existingBySlug = new Map(existing.map(p => [p.slug, p]))

  // Checked up front, in memory, against the products fetched above - no DB round trip
  // per row, and one row's stale stock can't block the rest of the file.
  for (const row of updates) {
    if (row.patch.stock === undefined) continue
    const seen = snapshots[row.slug] ? new Date(snapshots[row.slug]) : null
    if (!seen || Number.isNaN(seen.getTime())) {
      throw new ApiError(409, `Preview the file again before importing stock for ${row.slug}.`, { slug: row.slug })
    }
    const current = existingBySlug.get(row.slug)
    if (!current || new Date(current.updatedAt).getTime() !== seen.getTime()) {
      throw new ApiError(409, `Stock for ${row.slug} changed since the preview. Preview the file again.`, { slug: row.slug })
    }
  }

  // Batched into a handful of round trips (insertMany/bulkWrite) instead of one per row -
  // a few hundred sequential round trips used to blow past MongoDB's transaction time
  // limit and abort with "NoSuchTransaction".
  const session = await mongoose.startSession()
  let written = 0
  let stockChanges = 0
  try {
    await session.withTransaction(async () => {
      await ensureCategories(preview.newCategories.map(c => c.key), { session })
      if (creates.length) {
        const createdDocs = await Product.insertMany(creates.map(row => row.doc), { session, ordered: true })
        const stockLogs = createdDocs
          .filter(doc => doc.stock > 0)
          .map(doc => ({
            productId: doc._id, change: doc.stock, previousStock: 0, newStock: doc.stock,
            reason: 'import', staffId: req.staff._id,
          }))
        if (stockLogs.length) await StockLog.insertMany(stockLogs, { session })
        written += createdDocs.length
      }

      if (updates.length) {
        const ops = updates.map(row => {
          const filter = { slug: row.slug }
          if (row.patch.stock !== undefined) filter.updatedAt = existingBySlug.get(row.slug).updatedAt
          return { updateOne: { filter, update: { $set: row.patch } } }
        })
        const result = await Product.bulkWrite(ops, { session, ordered: false })
        if (result.matchedCount !== updates.length) {
          throw new ApiError(409, 'A product changed since the preview. Preview the file again.')
        }

        const stockLogs = updates
          .filter(row => row.patch.stock !== undefined)
          .map(row => {
            const prev = existingBySlug.get(row.slug)
            return {
              productId: prev._id,
              change: row.patch.stock - prev.stock,
              previousStock: prev.stock,
              newStock: row.patch.stock,
              reason: 'import',
              staffId: req.staff._id,
            }
          })
        if (stockLogs.length) await StockLog.insertMany(stockLogs, { session })
        stockChanges = stockLogs.length
        written += updates.length
      }
    })
  } finally {
    await session.endSession()
  }

  res.json({ ...visible, written, stockChanges })
}))

export default router
