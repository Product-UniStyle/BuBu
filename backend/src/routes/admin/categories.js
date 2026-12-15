import { Router } from 'express'
import { z } from 'zod'
import Category from '../../models/Category.js'
import Product from '../../models/Product.js'
import { ApiError, asyncHandler } from '../../lib/errors.js'
import { categoryKey } from '../../lib/categories.js'

const router = Router()

const text = z.string().trim().max(200).optional()
const categoryInput = z.object({
  name: z.object({ en: z.string().trim().min(1, 'English name is required').max(80), ar: text }),
  subtitle: z.object({ en: text, ar: text }).optional(),
  color: z.string().trim().regex(/^(#[0-9a-fA-F]{6})?$/, 'Colour must look like #d81f5f').optional(),
  image: z.string().trim().max(500).optional(),
  order: z.number().int().min(0).max(10000).optional(),
  active: z.boolean().optional(),
})

// Every category with how many products use it, so staff can see which ones are empty.
router.get('/', asyncHandler(async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ order: 1, 'name.en': 1 }).lean(),
    Product.aggregate([{ $group: { _id: '$category', products: { $sum: 1 } } }]),
  ])
  const byKey = new Map(counts.map(c => [c._id, c.products]))
  res.json(categories.map(c => ({ ...c, products: byKey.get(c.key) ?? 0 })))
}))

router.post('/', asyncHandler(async (req, res) => {
  const body = categoryInput.extend({ key: z.string().optional() }).parse(req.body)
  const key = categoryKey(body.key || body.name.en)
  if (!key) throw new ApiError(400, 'Give the category a name with letters or numbers')
  if (await Category.exists({ key })) throw new ApiError(409, `A category with the code "${key}" already exists`)
  const category = await Category.create({ ...body, key })
  res.status(201).json({ ...category.toObject(), products: 0 })
}))

// The key never changes here: products point at it, so renaming means changing the name instead.
router.put('/:id', asyncHandler(async (req, res) => {
  const body = categoryInput.partial().parse(req.body)
  const category = await Category.findByIdAndUpdate(req.params.id, { $set: body }, { new: true, runValidators: true }).lean()
  if (!category) throw new ApiError(404, 'Category not found')
  res.json({ ...category, products: await Product.countDocuments({ category: category.key }) })
}))

export default router
