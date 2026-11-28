import { Router } from 'express'
import { z } from 'zod'
import Product from '../models/Product.js'
import Order from '../models/Order.js'
import { ApiError, asyncHandler } from '../lib/errors.js'
import { requireCustomer } from '../middleware/auth.js'

const router = Router()
router.use(requireCustomer)

const addressSchema = z.object({
  name: z.string().trim().min(1),
  phone: z.string().trim().min(5),
  emirate: z.string().trim().min(1),
  area: z.string().trim().min(1),
  street: z.string().trim().min(1),
  notes: z.string().trim().max(500).optional().default(''),
})

router.get('/addresses', asyncHandler(async (req, res) => {
  res.json(req.user.addresses)
}))

router.post('/addresses', asyncHandler(async (req, res) => {
  const address = addressSchema.parse(req.body)
  req.user.addresses.push(address)
  await req.user.save()
  res.status(201).json(req.user.addresses)
}))

router.delete('/addresses/:id', asyncHandler(async (req, res) => {
  const before = req.user.addresses.length
  req.user.addresses = req.user.addresses.filter(a => String(a._id) !== req.params.id)
  if (req.user.addresses.length === before) throw new ApiError(404, 'Address not found')
  await req.user.save()
  res.json(req.user.addresses)
}))

// Wishlist is stored as product references and returned as slugs.
router.get('/wishlist', asyncHandler(async (req, res) => {
  const products = await Product.find({ _id: { $in: req.user.wishlist }, active: true }).select('slug').lean()
  res.json({ slugs: products.map(p => p.slug) })
}))

router.post('/wishlist', asyncHandler(async (req, res) => {
  const { slug } = z.object({ slug: z.string().min(1) }).parse(req.body)
  const product = await Product.findOne({ slug: slug.toLowerCase(), active: true })
  if (!product) throw new ApiError(404, 'That snack was not found')
  const has = req.user.wishlist.some(id => String(id) === String(product._id))
  req.user.wishlist = has
    ? req.user.wishlist.filter(id => String(id) !== String(product._id))
    : [...req.user.wishlist, product._id]
  await req.user.save()
  const products = await Product.find({ _id: { $in: req.user.wishlist }, active: true }).select('slug').lean()
  res.json({ slugs: products.map(p => p.slug) })
}))

router.get('/orders', asyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean()
  res.json(orders.map(o => ({
    orderNo: o.orderNo,
    status: o.status,
    totalFils: o.totalFils,
    itemCount: o.items.reduce((n, i) => n + i.qty, 0),
    area: o.address.area,
    createdAt: o.createdAt,
    items: o.items.map(i => ({ slug: i.slug, name: i.name, qty: i.qty, packLabel: i.packLabel, image: i.image })),
  })))
}))

export default router
