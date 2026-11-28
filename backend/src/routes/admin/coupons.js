import { Router } from 'express'
import { z } from 'zod'
import Coupon from '../../models/Coupon.js'
import { ApiError, asyncHandler } from '../../lib/errors.js'

const router = Router()

const couponInput = z.object({
  code: z.string().trim().min(2).max(40).toUpperCase(),
  percent: z.number().int().min(1).max(100),
  expiresAt: z.string().datetime().nullable().optional(),
  usageLimit: z.number().int().min(0).optional(),
  active: z.boolean().optional(),
})

router.get('/', asyncHandler(async (_req, res) => {
  res.json(await Coupon.find().sort({ createdAt: -1 }).lean())
}))

router.post('/', asyncHandler(async (req, res) => {
  const body = couponInput.parse(req.body)
  if (await Coupon.exists({ code: body.code })) throw new ApiError(409, 'That coupon code already exists')
  const coupon = await Coupon.create({
    ...body,
    expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
    usageLimit: body.usageLimit ?? 0,
  })
  res.status(201).json(coupon)
}))

router.put('/:id', asyncHandler(async (req, res) => {
  const body = couponInput.partial().parse(req.body)
  const coupon = await Coupon.findById(req.params.id)
  if (!coupon) throw new ApiError(404, 'Coupon not found')
  for (const [field, value] of Object.entries(body)) {
    coupon[field] = field === 'expiresAt' && value ? new Date(value) : value
  }
  await coupon.save()
  res.json(coupon)
}))

router.delete('/:id', asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, { active: false }, { new: true })
  if (!coupon) throw new ApiError(404, 'Coupon not found')
  res.json(coupon)
}))

export default router
