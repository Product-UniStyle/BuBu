import { Router } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import Order, { ORDER_STATUSES } from '../../models/Order.js'
import Product from '../../models/Product.js'
import StockLog from '../../models/StockLog.js'
import { ApiError, asyncHandler } from '../../lib/errors.js'

const router = Router()

const NEXT = {
  placed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
}

router.get('/', asyncHandler(async (req, res) => {
  const filter = {}
  if (req.query.status && ORDER_STATUSES.includes(String(req.query.status))) filter.status = String(req.query.status)
  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(200).lean()
  res.json(orders.map(o => ({ ...o, id: String(o._id) })))
}))

router.get('/:id', asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).lean()
  if (!order) throw new ApiError(404, 'Order not found')
  res.json({ ...order, id: String(order._id) })
}))

router.patch('/:id/status', asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(ORDER_STATUSES) }).parse(req.body)
  if (status === 'refunded' && req.staff.role !== 'admin') {
    throw new ApiError(403, 'Only an admin can refund an order')
  }

  const session = await mongoose.startSession()
  let updated = null
  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(req.params.id).session(session)
      if (!order) throw new ApiError(404, 'Order not found')
      if (order.status === status) { updated = order; return }
      if (!NEXT[order.status].includes(status)) {
        throw new ApiError(400, `Cannot move an order from ${order.status} to ${status}`)
      }
      if (status === 'cancelled') {
        for (const item of order.items) {
          const product = await Product.findById(item.productId).session(session)
          if (!product) continue
          const previousStock = product.stock
          product.stock = previousStock + item.units
          await product.save({ session })
          await StockLog.create([{
            productId: product._id, orderId: order._id, change: item.units,
            previousStock, newStock: product.stock, reason: 'cancelled', staffId: req.staff._id,
          }], { session })
        }
      }
      if (status === 'delivered') order.payment.status = 'paid'
      order.status = status
      order.statusHistory.push({ status, by: req.staff.email })
      await order.save({ session })
      updated = order
    })
  } finally {
    await session.endSession()
  }
  res.json({ ...updated.toObject(), id: String(updated._id) })
}))

export default router
