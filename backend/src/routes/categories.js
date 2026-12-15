import { Router } from 'express'
import Category from '../models/Category.js'
import { asyncHandler } from '../lib/errors.js'

const router = Router()

// Categories the store may show. The store also hides any that have no products for sale.
router.get('/', asyncHandler(async (_req, res) => {
  const categories = await Category.find({ active: true }).sort({ order: 1, 'name.en': 1 }).lean()
  res.json(categories)
}))

export default router
