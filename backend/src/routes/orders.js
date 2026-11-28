import { Router } from 'express'
import mongoose from 'mongoose'
import { z } from 'zod'
import Product from '../models/Product.js'
import Coupon from '../models/Coupon.js'
import Order from '../models/Order.js'
import StockLog from '../models/StockLog.js'
import { ApiError, asyncHandler } from '../lib/errors.js'
import { orderTotals } from '../lib/pricing.js'
import { optionalCustomer } from '../middleware/auth.js'
import { orderCreateLimiter, orderLookupLimiter } from '../lib/rateLimit.js'

const router = Router()

const cartSchema = z.object({
  items: z.array(z.object({
    slug: z.string().trim().min(1),
    packKey: z.string().trim().min(1),
    qty: z.number().int().positive().max(99),
  })).min(1).max(50),
  couponCode: z.string().trim().max(40).optional().nullable(),
})

const addressSchema = z.object({
  name: z.string().trim().min(1),
  phone: z.string().trim().min(5),
  emirate: z.string().trim().min(1),
  area: z.string().trim().min(1),
  street: z.string().trim().min(1),
  notes: z.string().trim().max(500).optional().default(''),
})

const orderSchema = cartSchema.extend({
  address: addressSchema,
  email: z.string().email().optional(),
})

const orderJson = o => ({
  id: String(o._id),
  orderNo: o.orderNo,
  status: o.status,
  email: o.email,
  items: o.items.map(i => ({
    productId: String(i.productId), slug: i.slug, name: i.name, packKey: i.packKey,
    packLabel: i.packLabel, image: i.image, units: i.units, qty: i.qty, unitPriceFils: i.unitPriceFils,
  })),
  address: o.address,
  couponCode: o.couponCode,
  subtotalFils: o.subtotalFils,
  discountFils: o.discountFils,
  shippingFils: o.shippingFils,
  codFeeFils: o.codFeeFils,
  vatFils: o.vatFils,
  totalFils: o.totalFils,
  payment: o.payment,
  statusHistory: o.statusHistory,
  createdAt: o.createdAt,
})

// Prices come from the database only; the client sends slug, pack and quantity.
async function resolveLines(items, session) {
  const slugs = [...new Set(items.map(i => i.slug.toLowerCase()))]
  let query = Product.find({ slug: { $in: slugs }, active: true })
  if (session) query = query.session(session)
  const products = await query
  const bySlug = new Map(products.map(p => [p.slug, p]))
  return items.map(item => {
    const product = bySlug.get(item.slug.toLowerCase())
    if (!product) throw new ApiError(400, 'One of these snacks is no longer available')
    const pack = product.packs.find(p => p.key === item.packKey)
    if (!pack) throw new ApiError(400, `Pack ${item.packKey} is not available for ${product.name.en}`)
    const units = pack.units * item.qty
    return { product, pack, qty: item.qty, units, lineFils: pack.priceFils * item.qty }
  })
}

async function findCoupon(code) {
  if (!code) return null
  const coupon = await Coupon.findOne({ code: code.trim().toUpperCase() })
  if (!coupon || !coupon.active) throw new ApiError(400, 'That coupon code is not valid')
  if (coupon.expiresAt && coupon.expiresAt <= new Date()) throw new ApiError(400, 'That coupon has expired')
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) throw new ApiError(400, 'That coupon has been fully used')
  return coupon
}

const quoteOf = (lines, coupon) => orderTotals(
  lines.reduce((sum, l) => sum + l.lineFils, 0),
  coupon?.percent ?? 0,
)

const newOrderNo = () =>
  `BU-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`

router.post('/quote', asyncHandler(async (req, res) => {
  const body = cartSchema.parse(req.body)
  const lines = await resolveLines(body.items)
  const coupon = await findCoupon(body.couponCode)
  const short = lines.find(l => l.product.stock < l.units)
  if (short) {
    throw new ApiError(409, `Only ${short.product.stock} left of ${short.product.name.en}`, { slug: short.product.slug })
  }
  res.json({
    items: lines.map(l => ({
      slug: l.product.slug,
      name: l.product.name,
      packKey: l.pack.key,
      packLabel: l.pack.label,
      units: l.units,
      qty: l.qty,
      unitPriceFils: l.pack.priceFils,
      lineFils: l.lineFils,
      image: l.product.images?.[0] ?? '',
    })),
    coupon: coupon ? { code: coupon.code, percent: coupon.percent } : null,
    ...quoteOf(lines, coupon),
  })
}))

router.post('/', orderCreateLimiter, optionalCustomer, asyncHandler(async (req, res) => {
  const body = orderSchema.parse(req.body)
  const key = (req.get('idempotency-key') || '').trim()
  if (!key) throw new ApiError(400, 'Idempotency-Key header is required')

  const existing = await Order.findOne({ idempotencyKey: key })
  if (existing) return res.status(200).json(orderJson(existing))

  const email = (req.user?.email || body.email || '').toLowerCase()
  if (!email) throw new ApiError(400, 'An email address is needed for the order')

  const lines = await resolveLines(body.items)
  const coupon = await findCoupon(body.couponCode)
  const sums = quoteOf(lines, coupon)

  const session = await mongoose.startSession()
  let created = null
  try {
    await session.withTransaction(async () => {
      if (coupon) {
        const used = await Coupon.findOneAndUpdate(
          {
            _id: coupon._id,
            active: true,
            $and: [
              { $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
              { $or: [{ usageLimit: 0 }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] },
            ],
          },
          { $inc: { usedCount: 1 } },
          { session, new: true },
        )
        if (!used) throw new ApiError(400, 'That coupon is no longer available')
      }

      const logs = []
      for (const line of lines) {
        const before = await Product.findOneAndUpdate(
          { _id: line.product._id, active: true, stock: { $gte: line.units } },
          { $inc: { stock: -line.units } },
          { session, new: false },
        )
        if (!before) throw new ApiError(409, `Not enough ${line.product.name.en} left`)
        logs.push({
          productId: line.product._id,
          change: -line.units,
          previousStock: before.stock,
          newStock: before.stock - line.units,
          reason: 'order',
        })
      }

      const [order] = await Order.create([{
        orderNo: newOrderNo(),
        userId: req.user?._id ?? null,
        email,
        items: lines.map(l => ({
          productId: l.product._id,
          slug: l.product.slug,
          name: l.product.name,
          packKey: l.pack.key,
          packLabel: l.pack.label,
          image: l.product.images?.[0] ?? '',
          units: l.units,
          qty: l.qty,
          unitPriceFils: l.pack.priceFils,
        })),
        address: body.address,
        couponCode: coupon?.code ?? null,
        ...sums,
        payment: { method: 'cod', status: 'pending' },
        status: 'placed',
        statusHistory: [{ status: 'placed', by: req.user ? 'customer' : 'guest' }],
        idempotencyKey: key,
      }], { session })

      await StockLog.insertMany(
        logs.map(l => ({ ...l, orderId: order._id })),
        { session },
      )
      created = order
    })
  } catch (err) {
    if (err?.code === 11000) {
      const again = await Order.findOne({ idempotencyKey: key })
      if (again) return res.status(200).json(orderJson(again))
    }
    if (err?.code === 112 || err?.codeName === 'WriteConflict') {
      throw new ApiError(409, 'That snack just sold out, please try again')
    }
    throw err
  } finally {
    await session.endSession()
  }

  res.status(201).json(orderJson(created))
}))

// Guest lookup needs the order number and the email used to place it.
router.get('/lookup', orderLookupLimiter, asyncHandler(async (req, res) => {
  const { no, email } = z.object({ no: z.string().min(1), email: z.string().email() }).parse(req.query)
  const order = await Order.findOne({ orderNo: no.trim().toUpperCase(), email: email.toLowerCase() }).lean()
  if (!order) throw new ApiError(404, 'No order matches that number and email')
  res.json(orderJson(order))
}))

export default router
