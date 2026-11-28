import { Router } from 'express'
import Product from '../models/Product.js'
import { asyncHandler, ApiError } from '../lib/errors.js'

const router = Router()

router.get('/', asyncHandler(async (req, res) => {
  const filter = { active: true }
  if (req.query.category) filter.category = String(req.query.category)
  const products = await Product.find(filter).sort({ best: -1, createdAt: 1 }).lean()
  res.json(products)
}))

router.get('/:slug', asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: String(req.params.slug).toLowerCase(), active: true }).lean()
  if (!product) throw new ApiError(404, 'That snack was not found')
  res.json(product)
}))

export default router
