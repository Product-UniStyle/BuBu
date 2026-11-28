import { Router } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import Product from '../../models/Product.js'
import StockLog from '../../models/StockLog.js'
import { ApiError, asyncHandler } from '../../lib/errors.js'

const router = Router()
export const LOW_STOCK_THRESHOLD = 20

router.get('/', asyncHandler(async (_req, res) => {
  const products = await Product.find().select('slug name stock active images').sort({ stock: 1 }).lean()
  res.json({
    threshold: LOW_STOCK_THRESHOLD,
    products: products.filter(p => p.stock <= LOW_STOCK_THRESHOLD),
  })
}))

router.get('/logs', asyncHandler(async (_req, res) => {
  const logs = await StockLog.find().sort({ createdAt: -1 }).limit(100).populate('productId', 'slug name').lean()
  res.json(logs)
}))

router.post('/:id/adjust', asyncHandler(async (req, res) => {
  const { change, reason } = z.object({
    change: z.number().int().refine(v => v !== 0, 'Change cannot be zero'),
    reason: z.string().trim().min(3, 'Give a reason'),
  }).parse(req.body)

  const session = await mongoose.startSession()
  let result = null
  try {
    await session.withTransaction(async () => {
      const product = await Product.findById(req.params.id).session(session)
      if (!product) throw new ApiError(404, 'Product not found')
      const newStock = product.stock + change
      if (newStock < 0) throw new ApiError(400, 'Stock cannot go below zero')
      const previousStock = product.stock
      product.stock = newStock
      await product.save({ session })
      const [log] = await StockLog.create([{
        productId: product._id, change, previousStock, newStock, reason, staffId: req.staff._id,
      }], { session })
      result = { product, log }
    })
  } finally {
    await session.endSession()
  }
  res.json(result)
}))

export default router
